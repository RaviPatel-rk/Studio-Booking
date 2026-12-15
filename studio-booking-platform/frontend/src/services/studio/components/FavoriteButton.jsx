import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/services/auth/context/AuthContext';
import { favoriteApi } from '../api/reviewApi';

/**
 * A heart that saves a studio to the caller's favorites. A guest is sent to the login page.
 * `initial` says whether the studio is already a favorite; `onChange(isFavorite)` lets a list react (for example
 * the favorites page removes the card).
 */
export default function FavoriteButton({ studioId, initial = false, onChange }) {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [favorite, setFavorite] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle(event) {
    // The button sits on a card that is a link: do not follow it.
    event.preventDefault();
    event.stopPropagation();
    if (!isLoggedIn) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setBusy(true);
    try {
      if (favorite) await favoriteApi.remove(studioId);
      else await favoriteApi.add(studioId);
      setFavorite(!favorite);
      onChange?.(!favorite);
    } catch {
      // Leave the heart as it was; the next click tries again.
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={favorite ? 'favorite-btn favorite-on' : 'favorite-btn'}
      onClick={toggle}
      disabled={busy}
      aria-pressed={favorite}
      aria-label={favorite ? 'Remove from favorites' : 'Save to favorites'}
      title={favorite ? 'Remove from favorites' : 'Save to favorites'}
    >
      {favorite ? '♥' : '♡'}
    </button>
  );
}
