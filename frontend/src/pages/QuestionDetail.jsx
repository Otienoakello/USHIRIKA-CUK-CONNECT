import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import apiClient from '../api/client';
import { API_ENDPOINTS, buildUrl, VALIDATION_RULES } from '../shared/contracts';
import { useAuth } from '../contexts/AuthContext';
import WikiAnswer from '../components/WikiAnswer';
import { ArrowLeft, Send, Clock, User, Paperclip, Download, FileText, ExternalLink } from 'lucide-react';

/**
 * QuestionDetail — Full Q&A thread view.
 *
 * Backend response shapes:
 *   GET /api/questions/:questionId → { question }  (populated with authorId)
 *   GET /api/questions/:questionId/answers → { answers }
 *   POST /api/questions/:questionId/answers → { answer }
 *
 * Backend question model fields:
 *   title, body, authorId (populated → pseudonym, role), unitId, answerCount, tags, attachments, createdAt
 *
 * Backend answer model fields (populated):
 *   body, authorId.pseudonym, endorsed, upvoted, isLocked, currentVersion, createdAt, updatedAt
 */
export default function QuestionDetail() {
  const { questionId } = useParams();
  const { user, isLecturer } = useAuth();
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAnswerForm, setShowAnswerForm] = useState(false);
  const [answerBody, setAnswerBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [lightboxImg, setLightboxImg] = useState(null);

  const fetchQuestion = async () => {
    try {
      const url = buildUrl(API_ENDPOINTS.GET_QUESTION, { questionId });
      const res = await apiClient.get(url);
      if (res.status === 'success') {
        // Backend may return { question } or flat data
        setQuestion(res.data?.question || res.data);
      }
    } catch (err) {
      console.error('Failed to fetch question', err);
      setError('Could not load question.');
    }
  };

  const fetchAnswers = async () => {
    try {
      const url = buildUrl(API_ENDPOINTS.LIST_ANSWERS, { questionId });
      const res = await apiClient.get(url);
      if (res.status === 'success') {
        // Backend returns { answers } — sorted by endorsed, upvoted, createdAt
        const list = res.data?.answers || res.data || [];
        setAnswers(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      console.error('Failed to fetch answers', err);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([fetchQuestion(), fetchAnswers()]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionId]);

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (answerBody.trim().length < VALIDATION_RULES.answerBody.minLength) {
      setError(`Answer must be at least ${VALIDATION_RULES.answerBody.minLength} characters.`);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const url = buildUrl(API_ENDPOINTS.CREATE_ANSWER, { questionId });
      await apiClient.post(url, { body: answerBody });
      setAnswerBody('');
      setShowAnswerForm(false);
      await fetchAnswers();
    } catch (err) {
      setError(err.message || 'Failed to submit answer.');
    } finally {
      setSubmitting(false);
    }
  };

  // Author display — DD#3: students see pseudonyms only
  const displayQuestionAuthor = () => {
    // Backend populates authorId → { pseudonym, role }
    const author = question?.authorId || {};
    const pseudo = author.pseudonym || 'Unknown_Entity';
    if (isLecturer && author.name) {
      return `${author.name} (${pseudo})`;
    }
    return pseudo;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isImageAttachment = (att) => att.mimeType?.startsWith('image/');

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-pulse">
          <div className="loading-bar" />
          <span>Loading question...</span>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div style={{ textAlign: 'center', marginTop: '4rem' }}>
        <h2 style={{ color: 'var(--accent-red)' }}>Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Question not found or access denied.</p>
        <Link to="/" className="btn" style={{ width: 'auto', display: 'inline-block', marginTop: '2rem', padding: '0.75rem 2rem' }}>
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const imageAttachments = (question.attachments || []).filter(isImageAttachment);
  const docAttachments = (question.attachments || []).filter(a => !isImageAttachment(a));

  return (
    <div className="question-detail">
      {/* Navigation */}
      <Link to={`/units/${question.unitId?._id || question.unitId}`} className="back-link">
        <ArrowLeft size={16} />
        Back to Unit
      </Link>

      {/* Question Header */}
      <div className="question-detail-header">
        <h1 className="question-detail-title">{question.title}</h1>
        <div className="question-detail-meta">
          <span className="meta-item">
            <User size={14} />
            {displayQuestionAuthor()}
          </span>
          <span className="meta-item">
            <Clock size={14} />
            {new Date(question.createdAt).toLocaleString()}
          </span>
          {question.tags && question.tags.length > 0 && (
            <span className="meta-item">
              {question.tags.map(tag => (
                <span key={tag} className="tag-chip">{tag}</span>
              ))}
            </span>
          )}
          {question.attachments && question.attachments.length > 0 && (
            <span className="meta-item attachment-indicator">
              <Paperclip size={12} />
              {question.attachments.length} attachment{question.attachments.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Question Body */}
      <div className="question-detail-body">
        {question.body}
      </div>

      {/* ── Attachments ── */}
      {question.attachments && question.attachments.length > 0 && (
        <div className="attachments-section">
          <h3 className="attachments-title">
            <Paperclip size={16} />
            Attachments ({question.attachments.length})
          </h3>

          {/* Image gallery */}
          {imageAttachments.length > 0 && (
            <div className="attachments-gallery">
              {imageAttachments.map((att, i) => (
                <div
                  key={att.filename || i}
                  className="attachment-image-card"
                  onClick={() => setLightboxImg(att.url)}
                >
                  <img
                    src={att.url}
                    alt={att.originalName}
                    className="attachment-image-thumb"
                    loading="lazy"
                  />
                  <div className="attachment-image-overlay">
                    <ExternalLink size={16} />
                    <span>{att.originalName}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Document links */}
          {docAttachments.length > 0 && (
            <div className="attachments-docs">
              {docAttachments.map((att, i) => (
                <a
                  key={att.filename || i}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="attachment-doc-link"
                >
                  <FileText size={20} />
                  <div className="attachment-doc-info">
                    <span className="attachment-doc-name">{att.originalName}</span>
                    <span className="attachment-doc-meta">{formatFileSize(att.size)} · PDF</span>
                  </div>
                  <Download size={16} className="attachment-doc-download" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Lightbox */}
      {lightboxImg && (
        <div className="lightbox-overlay" onClick={() => setLightboxImg(null)}>
          <img src={lightboxImg} alt="Attachment preview" className="lightbox-image" />
          <span className="lightbox-close">&times;</span>
        </div>
      )}

      {/* Answers Section */}
      <div className="answers-section">
        <div className="answers-header">
          <h2>
            Answers
            <span className="answers-count">{answers.length}</span>
          </h2>
          {answers.length < 3 && (
            <button
              className="btn"
              onClick={() => setShowAnswerForm(!showAnswerForm)}
              style={{ width: 'auto', padding: '0.6rem 1.5rem' }}
            >
              {showAnswerForm ? 'Cancel' : 'Write an Answer'}
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="form-error">
            {error}
          </div>
        )}

        {/* Max answers notice */}
        {answers.length >= 3 && (
          <div className="empty-state" style={{ marginBottom: 'var(--space-lg)', borderColor: 'var(--accent-yellow)', color: 'var(--accent-yellow)' }}>
            Maximum of 3 answers reached for this question.
          </div>
        )}

        {/* New Answer Form */}
        {showAnswerForm && (
          <form onSubmit={handleSubmitAnswer} className="answer-form">
            <div className="answer-form-header">
              <Send size={16} />
              <span>Your Answer</span>
            </div>
            <textarea
              value={answerBody}
              onChange={(e) => setAnswerBody(e.target.value)}
              className="wiki-textarea"
              rows={8}
              placeholder="Compose your response... (min 10 characters)"
              required
            />
            <div className="answer-form-footer">
              <span className="char-count" style={{
                color: answerBody.length < VALIDATION_RULES.answerBody.minLength ? 'var(--accent-red)' : 'var(--text-muted)'
              }}>
                {answerBody.length} / {VALIDATION_RULES.answerBody.maxLength}
              </span>
              <button
                type="submit"
                className="btn"
                disabled={submitting}
                style={{ width: 'auto', padding: '0.6rem 2rem' }}
              >
                {submitting ? 'Submitting...' : 'Submit Answer'}
              </button>
            </div>
          </form>
        )}

        {/* Answer List */}
        <div className="answer-list">
          {answers.length === 0 ? (
            <div className="empty-state">
              No responses yet. Be the first to contribute.
            </div>
          ) : (
            answers.map((answer) => (
              <WikiAnswer
                key={answer._id}
                answer={answer}
                questionId={questionId}
                onUpdate={fetchAnswers}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
