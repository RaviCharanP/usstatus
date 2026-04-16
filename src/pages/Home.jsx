import { useEffect, useState } from 'react';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import StatusButton from '../components/StatusButton';
import { ALLOWED_USERS, db } from '../firebase/firebaseConfig';

const QUICK_STATUSES = [
  'Eating 🍽',
  'Bathing 🚿',
  'Gym 🏋️',
  'Working 💻',
  'Sleeping 😴',
  'Outside 🚶',
];

const MAX_STATUS_LENGTH = 50;
const IDLE_MINUTES = 60;

function getMinutesAgo(timestamp) {
  if (!timestamp?.toDate) {
    return null;
  }

  const diffMs = Date.now() - timestamp.toDate().getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / 60000));
  return diffMinutes;
}

function formatLastUpdated(timestamp) {
  const minutesAgo = getMinutesAgo(timestamp);

  if (minutesAgo === null) {
    return 'Last updated unknown';
  }

  if (minutesAgo < 1) {
    return 'Last updated just now';
  }

  if (minutesAgo === 1) {
    return 'Last updated 1 min ago';
  }

  return `Last updated ${minutesAgo} mins ago`;
}

function getDisplayStatus(userData) {
  const minutesAgo = getMinutesAgo(userData?.updatedAt);

  if (minutesAgo !== null && minutesAgo >= IDLE_MINUTES) {
    return 'Idle';
  }

  return userData?.status?.trim() || 'No status yet';
}

function Home({ currentUser, onLogout }) {
  const [statusInput, setStatusInput] = useState('');
  const [profiles, setProfiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [, setRefreshTick] = useState(0);

  const currentUserMeta = ALLOWED_USERS.find((user) => user.uid === currentUser.uid);
  const otherUserMeta = ALLOWED_USERS.find((user) => user.uid !== currentUser.uid);

  useEffect(() => {
    const pendingInitialSnapshots = new Set();

    const ensureCurrentUserDocument = async () => {
      try {
        const currentUserRef = doc(db, 'users', currentUser.uid);
        const existingDocument = await getDoc(currentUserRef);

        if (!existingDocument.exists()) {
          await setDoc(currentUserRef, {
            name: currentUserMeta?.name || currentUser.email || 'User',
            status: '',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (setupError) {
        setError(setupError.message || 'Failed to prepare your profile.');
      }
    };

    ensureCurrentUserDocument();

    const userIds = [currentUser.uid, otherUserMeta?.uid].filter(Boolean);
    userIds.forEach((userId) => pendingInitialSnapshots.add(userId));

    const unsubscribers = userIds.map((userId) =>
      onSnapshot(
        doc(db, 'users', userId),
        (snapshot) => {
          setProfiles((prev) => ({
            ...prev,
            [userId]: snapshot.exists()
              ? snapshot.data()
              : {
                  name: ALLOWED_USERS.find((user) => user.uid === userId)?.name || 'Unknown',
                  status: '',
                  updatedAt: null,
                },
          }));

          if (pendingInitialSnapshots.has(userId)) {
            pendingInitialSnapshots.delete(userId);
          }

          if (pendingInitialSnapshots.size === 0) {
            setLoading(false);
          }
        },
        (listenerError) => {
          setError(listenerError.message || 'Failed to load live status updates.');
          setLoading(false);
        },
      ),
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [currentUser.email, currentUser.uid, currentUserMeta?.name, otherUserMeta?.uid]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setRefreshTick((tick) => tick + 1);
    }, 60000);

    return () => window.clearInterval(intervalId);
  }, []);

  const updateStatus = async (newStatus) => {
    const trimmedStatus = newStatus.trim();

    if (!trimmedStatus) {
      setError('Status cannot be empty.');
      return;
    }

    if (trimmedStatus.length > MAX_STATUS_LENGTH) {
      setError(`Status must be ${MAX_STATUS_LENGTH} characters or fewer.`);
      return;
    }

    setSaving(true);
    setError('');

    try {
      await setDoc(
        doc(db, 'users', currentUser.uid),
        {
          status: trimmedStatus,
          updatedAt: serverTimestamp(),
          name: currentUserMeta?.name || currentUser.email || 'User',
        },
        { merge: true },
      );
      setStatusInput('');
    } catch (updateError) {
      setError(updateError.message || 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  };

  const yourProfile = profiles[currentUser.uid] || {
    name: currentUserMeta?.name || 'You',
    status: '',
    updatedAt: null,
  };

  const otherProfile = profiles[otherUserMeta?.uid] || {
    name: otherUserMeta?.name || 'Other User',
    status: '',
    updatedAt: null,
  };

  return (
    <main className="app-shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">Private Status Space</p>
          <h1>Us Status</h1>
          <p className="subtitle">See each other&apos;s current status instantly from anywhere.</p>
        </div>
        <button type="button" className="ghost-button" onClick={onLogout}>
          Log Out
        </button>
      </section>

      {loading ? (
        <div className="panel loading-panel">Loading live statuses...</div>
      ) : (
        <div className="status-grid">
          <section className="panel">
            <p className="section-label">Your Status</p>
            <h2>{yourProfile.name}</h2>
            <p className="status-text">{getDisplayStatus(yourProfile)}</p>
            <p className="muted-text">{formatLastUpdated(yourProfile.updatedAt)}</p>

            <div className="composer">
              <input
                type="text"
                value={statusInput}
                maxLength={MAX_STATUS_LENGTH}
                onChange={(event) => setStatusInput(event.target.value)}
                placeholder="Type your status..."
                className="status-input"
              />
              <button
                type="button"
                className="primary-button"
                onClick={() => updateStatus(statusInput)}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Set Status'}
              </button>
            </div>

            <div className="quick-actions">
              {QUICK_STATUSES.map((status) => (
                <StatusButton key={status} label={status} onClick={updateStatus} />
              ))}
            </div>
          </section>

          <section className="panel accent-panel">
            <p className="section-label">{otherProfile.name} Status</p>
            <h2>{otherProfile.name}</h2>
            <p className="status-text">{getDisplayStatus(otherProfile)}</p>
            <p className="muted-text">{formatLastUpdated(otherProfile.updatedAt)}</p>
            <div className="readonly-box">
              Read only. This card updates automatically when {otherProfile.name} changes status.
            </div>
          </section>
        </div>
      )}

      {error ? <div className="error-banner">{error}</div> : null}
    </main>
  );
}

export default Home;
