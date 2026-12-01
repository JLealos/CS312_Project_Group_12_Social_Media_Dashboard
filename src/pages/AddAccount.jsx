
import { useState } from "react";

function AddAccount({ onAdd, onCancel }) {
  const [platform, setPlatform] = useState("Instagram");
  const [username, setUsername] = useState("");
  const [followers, setFollowers] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();

    if (!username.trim()) {
      setError("Please enter a username.");
      return;
    }

    onAdd({
      platform,
      username: username.trim(),
      follower_count: Number(followers) || 0,
    });
  }

  return (
    <div className="account-form-card">
      <h2>Add Social Media Account</h2>
      <p>Enter the account details to add it to your dashboard.</p>

      <form onSubmit={handleSubmit}>
        <label>Platform</label>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
        >
          <option value="Instagram">Instagram</option>
          <option value="Facebook">Facebook</option>
          <option value="X">X (Twitter)</option>
        </select>

        <label>Username</label>
        <input
          type="text"
          placeholder="Enter username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <label>Follower Count</label>
        <input
          type="number"
          min="0"
          placeholder="0"
          value={followers}
          onChange={(e) => setFollowers(e.target.value)}
        />

        {error && <p className="form-error">{error}</p>}

        <div className="form-buttons">
          <button type="submit" className="primary-button">
            Add Account
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default AddAccount;
