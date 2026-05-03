import { useEffect, useState } from 'react';
import { getAdminFeedback, updateAdminFeedbackStatus } from '../../services/adminApi.js';

const statusOptions = ['new', 'reviewed', 'resolved', 'ignored'];

export default function AdminFeedback() {
  const [feedback, setFeedback] = useState([]);
  const [error, setError] = useState('');

  const loadFeedback = () =>
    getAdminFeedback()
      .then((response) => setFeedback(response.data || []))
      .catch((err) => setError(err.message || 'Failed to load feedback'));

  useEffect(() => {
    loadFeedback();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await updateAdminFeedbackStatus(id, status);
      await loadFeedback();
    } catch (err) {
      setError(err.message || 'Failed to update feedback');
    }
  };

  return (
    <section>
      <h1 className="text-4xl font-black">Feedback</h1>
      <p className="mt-2 text-sm font-semibold text-stone-500">Review user feedback and track what should improve next.</p>
      {error ? <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-600">{error}</p> : null}

      <div className="mt-6 overflow-hidden rounded-3xl border border-orange-100 bg-white/85">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-orange-50 text-xs uppercase tracking-widest text-stone-500">
            <tr><th className="p-4">Rating</th><th>Type</th><th>Message</th><th>User</th><th>Status</th><th>Created</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {feedback.map((item) => (
              <tr key={item._id} className="border-t border-orange-50 align-top">
                <td className="p-4 font-black">{item.rating}/5</td>
                <td>{item.type}</td>
                <td className="max-w-sm whitespace-pre-wrap py-4 font-semibold text-stone-600">{item.message}</td>
                <td>{item.userId?.email || 'Guest'}</td>
                <td>{item.status}</td>
                <td>{item.createdAt ? new Date(item.createdAt).toLocaleString() : '-'}</td>
                <td>
                  <select
                    value={item.status}
                    onChange={(event) => updateStatus(item._id, event.target.value)}
                    className="rounded-xl border border-orange-100 px-3 py-2 text-xs font-black"
                  >
                    {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {!feedback.length ? (
              <tr><td colSpan="7" className="p-8 text-center font-bold text-stone-400">No feedback yet.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
