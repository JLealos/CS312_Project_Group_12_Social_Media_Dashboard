import { useState } from "react";

function Composer({ onSchedule, onCancel }) {
  const [platform, setPlatform] = useState("Instagram");
  const [text, setText] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();

    if (!text.trim()) {
      setError("Please write something for your post.");
      return;
    }

    if (!date || !time) {
      setError("Please select a date and time.");
      return;
    }

    const scheduledDate = new Date(`${date}T${time}`);

    if (scheduledDate <= new Date()) {
      setError("Please choose a future date and time.");
      return;
    }

    onSchedule({
      platform,
      text: text.trim(),
      date,
      time,
    });
  }

  return (
    <section className="panel composer-panel">
      <h2>Create a Scheduled Post</h2>
      <p>Write your post and choose when you want it scheduled.</p>

      <form onSubmit={handleSubmit} className="composer-form">
        <label>Platform</label>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
        >
          <option value="Instagram">Instagram</option>
          <option value="Facebook">Facebook</option>
          <option value="Twitter / X">Twitter / X</option>
        </select>

        <label>Post Content</label>
        <textarea
          rows="6"
          maxLength="500"
          placeholder="What would you like to post?"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="character-count">
          {text.length} / 500 characters
        </div>

        <label>Schedule Date</label>
        <input
          type="date"
          value={date}
          min={new Date().toISOString().split("T")[0]}
          onChange={(e) => setDate(e.target.value)}
        />

        <label>Schedule Time</label>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />

        {error && <p className="form-error">{error}</p>}

        <div className="form-buttons">
          <button type="submit" className="primary-button">
            Schedule Post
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
    </section>
  );
}

export default Composer;