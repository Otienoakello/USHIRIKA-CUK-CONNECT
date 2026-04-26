import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import apiClient from '../api/client';
import { API_ENDPOINTS, buildUrl, VALIDATION_RULES } from '../shared/contracts';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Plus, MessageSquare, Clock, User, ChevronRight, Paperclip, X, FileText, Image as ImageIcon } from 'lucide-react';

const MAX_FILES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];

export default function UnitSpace() {
  const { unitId } = useParams();
  const { user, isLecturer } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unitInfo, setUnitInfo] = useState(null);
  
  // New Question Form state
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState([]);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const fetchQuestions = async () => {
    try {
      const endpoint = buildUrl(API_ENDPOINTS.LIST_QUESTIONS, { unitId });
      const response = await apiClient.get(endpoint);
      if (response.status === 'success') {
        setQuestions(response.data?.questions || response.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnit = async () => {
    try {
      const endpoint = buildUrl(API_ENDPOINTS.GET_UNIT, { unitId });
      const response = await apiClient.get(endpoint);
      if (response.status === 'success') {
        setUnitInfo(response.data?.unit || response.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUnit();
    fetchQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitId]);

  // ── File handling ──
  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    setFormError(null);

    // Validate each file
    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setFormError(`"${file.name}" is not supported. Use JPG, PNG, GIF, WebP, or PDF.`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setFormError(`"${file.name}" is too large. Maximum size is 5MB.`);
        return;
      }
    }

    // Check total count
    if (files.length + selected.length > MAX_FILES) {
      setFormError(`You can attach up to ${MAX_FILES} files per question.`);
      return;
    }

    setFiles(prev => [...prev, ...selected]);
    // Reset input so the same file can be re-selected if removed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isImageFile = (file) => file.type.startsWith('image/');

  const handlePostQuestion = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < VALIDATION_RULES.questionTitle.minLength) {
      setFormError(`Title must be at least ${VALIDATION_RULES.questionTitle.minLength} characters.`);
      return;
    }
    if (body.trim().length < VALIDATION_RULES.questionBody.minLength) {
      setFormError(`Body must be at least ${VALIDATION_RULES.questionBody.minLength} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = buildUrl(API_ENDPOINTS.CREATE_QUESTION, { unitId });

      // Build FormData for multipart upload
      const formData = new FormData();
      formData.append('title', title);
      formData.append('body', body);
      files.forEach(file => {
        formData.append('attachments', file);
      });

      await apiClient.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setShowForm(false);
      setTitle('');
      setBody('');
      setFiles([]);
      fetchQuestions();
    } catch (e) {
      setFormError(e.message || "Failed to post question.");
    } finally {
      setSubmitting(false);
    }
  };

  // Display author based on DD#3
  const displayAuthor = (q) => {
    const author = q.authorId || {};
    const pseudo = author.pseudonym || 'Unknown_Entity';
    if (isLecturer && author.name) return `${author.name} (${pseudo})`;
    return pseudo;
  };

  return (
    <div>
      {/* Header */}
      <div className="unit-space-header">
        <div>
          <Link to="/" className="back-link">
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>
          <h1 className="unit-space-title">
            {unitInfo ? (
              <>
                <span className="unit-code-tag">{unitInfo.code}</span>
                {unitInfo.name || unitInfo.title || 'Unit Space'}
              </>
            ) : (
              'Unit Space'
            )}
          </h1>
          {unitInfo?.description && (
            <p className="unit-space-desc">{unitInfo.description}</p>
          )}
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn"
          style={{ width: 'auto', padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          {showForm ? (
            'Cancel'
          ) : (
            <>
              <Plus size={16} />
              Ask a Question
            </>
          )}
        </button>
      </div>

      {/* New Question Form */}
      {showForm && (
        <div className="new-question-form">
          <h3 className="form-section-title">
            <MessageSquare size={18} />
            New Question
          </h3>
          {formError && (
            <div className="form-error">{formError}</div>
          )}
          <form onSubmit={handlePostQuestion}>
            <div className="form-group">
              <label>Question Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. How does the TCP handshake work?"
              />
              <span className="char-hint">
                {title.length} / {VALIDATION_RULES.questionTitle.maxLength}
              </span>
            </div>
            <div className="form-group">
              <label>Details</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                className="wiki-textarea"
                rows={6}
                placeholder="Describe your question in detail..."
              />
              <span className="char-hint">
                {body.length} / {VALIDATION_RULES.questionBody.maxLength}
              </span>
            </div>

            {/* ── File Attachments ── */}
            <div className="form-group">
              <label>Attachments (optional)</label>
              <div className="file-upload-area">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.gif,.webp,.pdf"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                  id="file-upload-input"
                />
                <button
                  type="button"
                  className="file-upload-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={files.length >= MAX_FILES}
                >
                  <Paperclip size={16} />
                  {files.length >= MAX_FILES ? 'Max files reached' : 'Attach files'}
                </button>
                <span className="file-upload-hint">
                  Images (JPG, PNG, GIF, WebP) or PDF · Max 5MB each · Up to {MAX_FILES} files
                </span>
              </div>

              {/* File Previews */}
              {files.length > 0 && (
                <div className="file-preview-list">
                  {files.map((file, index) => (
                    <div key={index} className="file-preview-item">
                      <div className="file-preview-icon">
                        {isImageFile(file) ? (
                          <img
                            src={URL.createObjectURL(file)}
                            alt={file.name}
                            className="file-preview-thumb"
                          />
                        ) : (
                          <FileText size={24} />
                        )}
                      </div>
                      <div className="file-preview-info">
                        <span className="file-preview-name">{file.name}</span>
                        <span className="file-preview-size">{formatFileSize(file.size)}</span>
                      </div>
                      <button
                        type="button"
                        className="file-preview-remove"
                        onClick={() => removeFile(index)}
                        title="Remove file"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Question'}
            </button>
          </form>
        </div>
      )}

      {/* Questions List */}
      {loading ? (
        <div className="loading-state">Loading questions...</div>
      ) : questions.length === 0 ? (
        <div className="empty-state">
          No questions yet. Be the first to ask!
        </div>
      ) : (
        <div className="questions-list">
          {questions.map(q => (
            <Link
              key={q._id}
              to={`/questions/${q._id}`}
              className="question-card"
            >
              <div className="question-card-content">
                <h3 className="question-card-title">{q.title}</h3>
                <p className="question-card-body">
                  {q.body?.length > 200 ? `${q.body.substring(0, 200)}...` : q.body}
                </p>
                <div className="question-card-meta">
                  <span className="meta-item">
                    <User size={12} />
                    {displayAuthor(q)}
                  </span>
                  <span className="meta-item">
                    <Clock size={12} />
                    {new Date(q.createdAt).toLocaleString()}
                  </span>
                  <span className="meta-item">
                    <MessageSquare size={12} />
                    {q.answerCount || 0} responses
                  </span>
                  {q.attachments && q.attachments.length > 0 && (
                    <span className="meta-item attachment-indicator">
                      <Paperclip size={12} />
                      {q.attachments.length} file{q.attachments.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>
              <div className="question-card-arrow">
                <ChevronRight size={20} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
