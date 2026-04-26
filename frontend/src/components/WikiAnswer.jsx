import React, { useState } from 'react';
import apiClient from '../api/client';
import { API_ENDPOINTS, buildUrl } from '../shared/contracts';
import { useAuth } from '../contexts/AuthContext';
import { Check, Lock, Edit3, History, ChevronDown, ChevronUp } from 'lucide-react';

/**
 * WikiAnswer — Renders a single answer with:
 * - Content display (pseudonym only for students, name for lecturers per DD#3)
 * - Edit capability (wiki-style, any enrolled user — unless locked)
 * - Endorse button (lecturers only — pins answer, green badge)
 * - Upvote/Lock button (lecturers only — locks from further editing)
 * - Revision history viewer
 *
 * Backend field mapping:
 *   answer.authorId.pseudonym  — author's pseudonym
 *   answer.endorsed            — boolean
 *   answer.upvoted             — boolean
 *   answer.isLocked            — boolean
 *   answer.currentVersion      — number
 *   answer.editHistory         — embedded array (loaded via revisions endpoint)
 */
export default function WikiAnswer({ answer, questionId, onUpdate }) {
  const { user, isLecturer } = useAuth();
  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState(answer.body);
  const [editSummary, setEditSummary] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [revisions, setRevisions] = useState([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const isLocked = answer.isLocked;
  const isEndorsed = answer.endorsed;

  // Determine display name — DD#3: students see pseudonyms only
  const displayAuthor = () => {
    // Backend populates authorId with { pseudonym, role, reputationScore }
    const author = answer.authorId || {};
    const pseudo = author.pseudonym || 'Unknown_Entity';
    if (isLecturer && author.name) {
      return (
        <span>
          <span className="answer-author-name">{author.name}</span>
          <span className="answer-author-pseudo"> ({pseudo})</span>
        </span>
      );
    }
    return <span className="answer-author-pseudo">{pseudo}</span>;
  };

  const handleEdit = async () => {
    if (editBody.trim().length < 10) return;
    setActionLoading('edit');
    try {
      const url = buildUrl(API_ENDPOINTS.UPDATE_ANSWER, { answerId: answer._id });
      await apiClient.patch(url, { body: editBody, editSummary: editSummary || undefined });
      setEditing(false);
      setEditSummary('');
      onUpdate?.();
    } catch (err) {
      alert(err.message || 'Edit failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleEndorse = async () => {
    setActionLoading('endorse');
    try {
      const url = buildUrl(API_ENDPOINTS.ENDORSE_ANSWER, { answerId: answer._id });
      await apiClient.patch(url);
      onUpdate?.();
    } catch (err) {
      alert(err.message || 'Endorsement failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpvote = async () => {
    setActionLoading('upvote');
    try {
      const url = buildUrl(API_ENDPOINTS.UPVOTE_ANSWER, { answerId: answer._id });
      await apiClient.patch(url);
      onUpdate?.();
    } catch (err) {
      alert(err.message || 'Upvote failed');
    } finally {
      setActionLoading(null);
    }
  };

  const loadRevisions = async () => {
    if (showHistory) {
      setShowHistory(false);
      return;
    }
    setLoadingRevisions(true);
    try {
      const url = buildUrl(API_ENDPOINTS.LIST_REVISIONS, { answerId: answer._id });
      const res = await apiClient.get(url);
      if (res.status === 'success') {
        // Backend returns { revisions } sorted by version desc
        setRevisions(res.data?.revisions || res.data || []);
      }
    } catch (err) {
      console.error('Failed to load revisions', err);
    } finally {
      setLoadingRevisions(false);
      setShowHistory(true);
    }
  };

  return (
    <div className={`answer-item ${isEndorsed ? 'answer-endorsed' : ''} ${isLocked ? 'answer-locked' : ''}`}>
      {/* Badges */}
      {isEndorsed && (
        <div className="badge endorsed">
          <Check size={10} style={{ marginRight: 4 }} />
          Endorsed
        </div>
      )}
      {isLocked && (
        <div className="badge locked">
          <Lock size={10} style={{ marginRight: 4 }} />
          Locked
        </div>
      )}

      {/* Author & Meta */}
      <div className="answer-meta">
        <span>By {displayAuthor()}</span>
        <span>
          {new Date(answer.updatedAt || answer.createdAt).toLocaleString()}
          {answer.currentVersion > 1 && (
            <span className="edit-count"> (v{answer.currentVersion})</span>
          )}
        </span>
      </div>

      {/* Body or Edit Mode */}
      {editing ? (
        <div className="answer-edit-zone">
          <textarea
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            className="wiki-textarea"
            rows={6}
          />
          <div className="form-group" style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
            <label style={{ fontSize: '0.65rem' }}>Edit Summary (optional)</label>
            <input
              type="text"
              value={editSummary}
              onChange={(e) => setEditSummary(e.target.value)}
              placeholder="Brief description of your changes..."
              maxLength={200}
            />
          </div>
          <div className="answer-edit-actions">
            <button
              className="btn"
              onClick={handleEdit}
              disabled={actionLoading === 'edit'}
              style={{ width: 'auto', padding: '0.5rem 1.5rem' }}
            >
              {actionLoading === 'edit' ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => { setEditing(false); setEditBody(answer.body); setEditSummary(''); }}
              style={{ width: 'auto', padding: '0.5rem 1.5rem' }}
            >
              Discard
            </button>
          </div>
        </div>
      ) : (
        <div className="answer-body">{answer.body}</div>
      )}

      {/* Action Toolbar */}
      <div className="answer-toolbar">
        <div className="answer-toolbar-left">
          {/* Wiki Edit button — any user, unless locked */}
          {!isLocked && !editing && (
            <button
              className="toolbar-btn"
              onClick={() => setEditing(true)}
              title="Edit this answer (wiki-style)"
            >
              <Edit3 size={14} />
              <span>Edit</span>
            </button>
          )}
          {isLocked && (
            <span className="toolbar-locked-label">
              <Lock size={12} /> Editing locked
            </span>
          )}
        </div>

        <div className="answer-toolbar-right">
          {/* Revision History */}
          <button className="toolbar-btn" onClick={loadRevisions}>
            <History size={14} />
            <span>{showHistory ? 'Hide' : 'History'}</span>
            {showHistory ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>

          {/* Lecturer-only: Endorse (toggle) */}
          {isLecturer && (
            <button
              className={`toolbar-btn ${isEndorsed ? 'toolbar-btn-endorse-active' : 'toolbar-btn-endorse'}`}
              onClick={handleEndorse}
              disabled={actionLoading === 'endorse'}
              title={isEndorsed ? 'Remove endorsement' : 'Endorse — pins answer to top (does NOT lock editing)'}
            >
              <Check size={14} />
              <span>{actionLoading === 'endorse' ? '...' : isEndorsed ? 'Remove Endorsement' : 'Endorse'}</span>
            </button>
          )}

          {/* Lecturer-only: Upvote/Lock (toggle) */}
          {isLecturer && (
            <button
              className={`toolbar-btn ${isLocked ? 'toolbar-btn-lock-active' : 'toolbar-btn-lock'}`}
              onClick={handleUpvote}
              disabled={actionLoading === 'upvote'}
              title={isLocked ? 'Remove upvote — unlocks editing' : 'Upvote — LOCKS this answer from further editing'}
            >
              <Lock size={14} />
              <span>{actionLoading === 'upvote' ? '...' : isLocked ? 'Unlock' : 'Upvote & Lock'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Revision History Panel */}
      {showHistory && (
        <div className="revision-panel">
          <h4 className="revision-title">Revision History</h4>
          {loadingRevisions ? (
            <div className="revision-loading">Loading...</div>
          ) : revisions.length === 0 ? (
            <div className="revision-empty">No revisions recorded.</div>
          ) : (
            <div className="revision-list">
              {revisions.map((rev, idx) => (
                <div key={rev._id || idx} className="revision-item">
                  <div className="revision-meta">
                    <span className="revision-version">v{rev.version}</span>
                    <span>{rev.editorId?.pseudonym || 'Unknown'}</span>
                    <span>{new Date(rev.editedAt).toLocaleString()}</span>
                    {rev.editSummary && (
                      <span className="revision-summary">"{rev.editSummary}"</span>
                    )}
                  </div>
                  <pre className="revision-body">{rev.body}</pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
