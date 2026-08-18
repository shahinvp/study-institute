import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import logo from '../assets/white.png';
import '../App.css';

function ViewClassLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);
  const [pdfLog, setPdfLog] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [historyLogs, setHistoryLogs] = useState([]);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const navigate = useNavigate();

  const closeLogDetails = () => {
    setSelectedLog(null);
  };

  const handleDownloadPDF = async (e, log) => {
    if (e) e.stopPropagation();
    setPdfLog(log);
    setIsGeneratingPdf(true);

    setTimeout(async () => {
      const element = document.getElementById('pdf-class-log-container');
      if (!element) {
        setIsGeneratingPdf(false);
        setPdfLog(null);
        return;
      }

      try {
        const pages = document.querySelectorAll('.pdf-log-page-section');
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();

        for (let i = 0; i < pages.length; i++) {
          const pageElement = pages[i];
          const canvas = await html2canvas(pageElement, {
            scale: 3,
            useCORS: true,
            logging: false
          });

          const imgData = canvas.toDataURL('image/jpeg', 1.0);
          const imgHeight = (canvas.height * pdfWidth) / canvas.width;

          if (i > 0) pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, imgHeight);
        }
        pdf.save(`${log.student_name}_Class_Log_${log.date}.pdf`);
      } catch (err) {
        console.error('PDF generation error:', err);
        alert('Failed to generate PDF document.');
      } finally {
        setIsGeneratingPdf(false);
        setPdfLog(null);
      }
    }, 400);
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(() => {
      fetchLogs();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/class-logs/`);
      if (!response.ok) throw new Error('Failed to fetch class logs');
      const data = await response.json();
      setLogs(data);
    } catch (err) {
      console.error(err);
      setError('Could not load class logs. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this class log?')) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/class-logs/${id}/`, { method: 'DELETE' });
      if (response.ok) {
        setLogs(logs.filter(log => log.id !== id));
        if (selectedLog && selectedLog.id === id) {
          setSelectedLog(null);
        }
      } else {
        alert('Failed to delete class log.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while trying to delete.');
    }
  };

  const handleEdit = (e, id) => {
    if (e) e.stopPropagation();
    navigate(`/edit-log/${id}`);
  };

  const handleViewHistory = async (e, id) => {
    if (e) e.stopPropagation();
    setLoadingHistory(true);
    setIsHistoryModalOpen(true);
    
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/class-logs/${id}/history/`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setHistoryLogs(data);
      } else {
        const errData = await response.json();
        alert(`Error: ${errData.error || 'Failed to fetch history'}`);
        setIsHistoryModalOpen(false);
      }
    } catch (err) {
      console.error(err);
      alert('Network error while fetching history.');
      setIsHistoryModalOpen(false);
    } finally {
      setLoadingHistory(false);
    }
  };

  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

  const filteredLogs = logs.filter(log => {
    // Center isolation: Non-managers only see class logs from their assigned center
    if (currentUser?.role !== 'Manager' && currentUser?.place && currentUser?.place !== 'All Centers') {
      if (log.place && log.place.toLowerCase() !== currentUser.place.toLowerCase()) {
        return false;
      }
    }
    const searchString = `${log.student_name} ${log.teacher_name} ${log.subject} ${log.place || ''}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });

  const groupedLogs = filteredLogs.reduce((acc, log) => {
    if (!acc[log.date]) {
      acc[log.date] = [];
    }
    acc[log.date].push(log);
    return acc;
  }, {});

  const sortedDates = Object.keys(groupedLogs).sort((a, b) => new Date(b) - new Date(a));

  if (loading) return <div className="page-container"><div className="loading-state">Loading logs...</div></div>;
  if (error) return <div className="page-container"><div className="error-state">{error}</div></div>;

  return (
    <div className="page-container table-page-container">
      <div className="table-wrapper" style={{ maxWidth: '100%', width: '100%' }}>
        <div className="table-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Daily Class Logs</h2>
            <p>View, edit, and manage all class sessions.</p>
          </div>
          <button
            className="submit-btn"
            style={{ width: 'auto', padding: '0.75rem 1.5rem', margin: 0 }}
            onClick={() => navigate('/add-log')}
          >
            + Add Class Log
          </button>
        </div>

        <div className="filters-container" style={{
          display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap',
          background: 'white', padding: '1.25rem', borderRadius: '12px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)', border: '1px solid #f3f4f6', alignItems: 'center'
        }}>
          <div style={{ flex: '1 1 300px', position: 'relative', display: 'flex', alignItems: 'center' }}>
            <svg width="20" height="20" fill="none" stroke="#9ca3af" viewBox="0 0 24 24" style={{ position: 'absolute', left: '12px' }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
            </svg>
            <input
              type="text"
              placeholder="Search by student, teacher, or subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '8px',
                border: '1px solid #e5e7eb', backgroundColor: '#f9fafb', fontSize: '0.95rem',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="empty-state">
            <p>No class logs found.</p>
          </div>
        ) : (
          <div>
            {sortedDates.map(date => (
              <div key={date} style={{ marginBottom: '3rem' }}>
                <h3 style={{
                  borderBottom: '2px solid #0ba355',
                  paddingBottom: '0.5rem',
                  marginBottom: '1rem',
                  color: '#0f172a',
                  display: 'inline-block'
                }}>
                  {new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </h3>
                <div className="table-responsive">
                  <table className="student-table" style={{ fontSize: '0.95rem' }}>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Teacher</th>
                        <th>Subject</th>
                        <th>Rating</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'center' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedLogs[date].map(log => (
                        <tr key={log.id} onClick={() => setSelectedLog(log)} className="clickable-row log-row">
                          <td><div className="student-name">{log.student_name}</div></td>
                          <td>{log.teacher_name}</td>
                          <td>{log.subject}</td>
                          <td>
                            <div style={{ color: '#f59e0b', fontSize: '1rem', letterSpacing: '1px' }}>
                              {'★'.repeat(log.rating || 5)}{'☆'.repeat(5 - (log.rating || 5))}
                            </div>
                          </td>
                          <td>
                            <span className={`course-badge ${log.class_status === 'Completed' ? 'success' : log.class_status === 'Cancelled' ? 'danger' : 'warning'}`}
                              style={{
                                backgroundColor: log.class_status === 'Completed' ? '#dcfce7' : log.class_status === 'Cancelled' ? '#fee2e2' : '#fef3c7',
                                color: log.class_status === 'Completed' ? '#166534' : log.class_status === 'Cancelled' ? '#991b1b' : '#92400e',
                                padding: '4px 8px', borderRadius: '12px', fontSize: '0.85rem', fontWeight: '600'
                              }}>
                              {log.class_status}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                              <button className="edit-btn" onClick={(e) => handleEdit(e, log.id)} title="Edit">
                                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                              </button>
                              <button className="delete-btn" style={{ color: '#0284c7', borderColor: '#bae6fd' }} onClick={(e) => handleDownloadPDF(e, log)} title="Download PDF">
                                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                              </button>
                              <button className="delete-btn" onClick={(e) => handleDelete(e, log.id)} title="Delete">
                                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedLog && (
        <div className="modal-overlay" onClick={closeLogDetails}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', width: '95%' }}>
            <div className="modal-header">
              <h2>Class Log Details</h2>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                {currentUser?.role === 'Manager' && (
                  <button className="edit-btn" style={{ backgroundColor: '#ffffff', color: '#8b5cf6', borderColor: '#8b5cf6' }} onClick={(e) => handleViewHistory(e, selectedLog.id)}>View History</button>
                )}
                <button className="edit-btn" onClick={(e) => handleEdit(e, selectedLog.id)}>Edit Log</button>
                <button className="delete-btn" style={{ color: '#0284c7', borderColor: '#bae6fd' }} onClick={(e) => handleDownloadPDF(e, selectedLog)}>Download PDF</button>
                <button className="close-btn" onClick={closeLogDetails}>&times;</button>
              </div>
            </div>

            <div className="modal-body" style={{ padding: '2rem' }}>
              <div className="detail-section">
                <h3>Session Information</h3>
                <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
                  <div className="detail-item"><span className="detail-label">Date</span><span className="detail-value">{selectedLog.date}</span></div>
                  <div className="detail-item"><span className="detail-label">Teacher</span><span className="detail-value">{selectedLog.teacher_name}</span></div>
                  <div className="detail-item"><span className="detail-label">Student</span><span className="detail-value">{selectedLog.student_name}</span></div>
                  <div className="detail-item"><span className="detail-label">Class/Grade</span><span className="detail-value">{selectedLog.class_grade}</span></div>
                  <div className="detail-item"><span className="detail-label">Subject</span><span className="detail-value">{selectedLog.subject}</span></div>
                  <div className="detail-item"><span className="detail-label">Tuition/Remedial</span><span className="detail-value">{selectedLog.tuition_remedial}</span></div>
                  <div className="detail-item"><span className="detail-label">Duration</span><span className="detail-value">{selectedLog.duration}</span></div>
                  <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value">{selectedLog.class_status}</span></div>
                  <div className="detail-item"><span className="detail-label">Rating</span><span className="detail-value" style={{ color: '#f59e0b', fontWeight: 'bold' }}>{'★'.repeat(selectedLog.rating || 5)}{'☆'.repeat(5 - (selectedLog.rating || 5))} ({selectedLog.rating || 5}/5 Stars)</span></div>
                </div>
              </div>

              <div className="detail-section" style={{ marginTop: '2.5rem' }}>
                <h3>Academic Details</h3>

                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>Topic Covered</h4>
                  <div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px' }}>
                    {selectedLog.topic_covered || 'None specified'}
                  </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>Homework</h4>
                  <div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px' }}>
                    {selectedLog.homework || 'None assigned'}
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>Remarks</h4>
                  <div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px' }}>
                    {selectedLog.remarks || 'No remarks'}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Animated PDF Generation Loading Overlay */}
      {isGeneratingPdf && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexDirection: 'column'
        }}>
          <style>{`
            @keyframes pulseGlow {
              0% { transform: scale(0.96); box-shadow: 0 0 0 0 rgba(11, 163, 85, 0.6); }
              70% { transform: scale(1.04); box-shadow: 0 0 0 16px rgba(11, 163, 85, 0); }
              100% { transform: scale(0.96); box-shadow: 0 0 0 0 rgba(11, 163, 85, 0); }
            }
            @keyframes bounceIcon {
              0%, 100% { transform: translateY(0); }
              50% { transform: translateY(-4px); }
            }
            @keyframes indeterminateProgress {
              0% { width: 0%; left: 0%; }
              50% { width: 70%; left: 15%; }
              100% { width: 100%; left: 100%; }
            }
          `}</style>
          <div style={{
            background: 'white',
            borderRadius: '24px',
            padding: '40px 50px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            maxWidth: '380px',
            position: 'relative'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0ba355 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 25px rgba(11, 163, 85, 0.4)',
              marginBottom: '20px',
              animation: 'pulseGlow 1.8s infinite ease-in-out'
            }}>
              <svg width="36" height="36" fill="none" stroke="white" strokeWidth="2.2" viewBox="0 0 24 24" style={{ animation: 'bounceIcon 1.5s infinite ease-in-out' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>

            <h3 style={{ margin: '0 0 8px 0', color: '#0f172a', fontSize: '20px', fontWeight: '800' }}>
              Generating Class Log PDF...
            </h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '13px', lineHeight: 1.4 }}>
              Creating your official class session report. Please wait a moment.
            </p>

            <div style={{
              width: '100%',
              height: '6px',
              backgroundColor: '#f1f5f9',
              borderRadius: '10px',
              marginTop: '24px',
              overflow: 'hidden',
              position: 'relative'
            }}>
              <div style={{
                height: '100%',
                backgroundColor: '#0ba355',
                borderRadius: '10px',
                position: 'absolute',
                animation: 'indeterminateProgress 1.5s infinite ease-in-out'
              }}></div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden A4 PDF Container matching Assessment PDF style */}
      {pdfLog && (
        <div style={{ position: 'absolute', top: '-15000px', left: '-15000px' }}>
          <div id="pdf-class-log-container">
            <div className="pdf-log-page-section" style={{
              width: '210mm',
              minHeight: '297mm',
              background: '#e3e5e8',
              boxSizing: 'border-box',
              fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
              color: '#1e293b',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Header Background */}
              <div style={{
                position: 'absolute',
                top: '8px', left: '8px', right: '8px',
                height: '240px',
                backgroundColor: '#e54c25', /* Hide & Seek Orange */
                borderRadius: '60px',
                zIndex: 0
              }}></div>

              {/* Content Container */}
              <div style={{ position: 'relative', zIndex: 1, padding: '50px 50px' }}>

                {/* Header Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', marginBottom: '30px' }}>
                  {/* Left Header Info */}
                  <div>
                    <div style={{ marginLeft: '10px' }}>
                      <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '1px' }}>Daily Class Session Log</div>
                      <div style={{ fontSize: '26px', fontWeight: '800', marginBottom: '15px' }}>{pdfLog.student_name}</div>
                    </div>

                    <div style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.22)',
                      borderRadius: '20px',
                      padding: '18px 24px',
                      minWidth: '300px'
                    }}>
                      <div style={{ fontSize: '11px', opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date & Class Info</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', marginTop: '2px' }}>
                        {pdfLog.date} ({pdfLog.class_grade})
                      </div>
                      <div style={{ fontSize: '12px', opacity: 0.9, marginTop: '4px' }}>
                        Subject: <strong>{pdfLog.subject}</strong> | Mode: <strong>{pdfLog.tuition_remedial}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Right Header Logo */}
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <img src={logo} alt="Hide & Seek Logo" style={{ height: '140px', objectFit: 'contain', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.1))', marginBottom: '8px' }} />

                  </div>
                </div>

                {/* Session Details Glass Card */}
                <div style={{
                  background: 'rgba(255, 255, 255, 0.85)',
                  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.9)',
                  borderRadius: '20px',
                  padding: '24px',
                  marginBottom: '20px'
                }}>
                  <div style={{ fontSize: '12px', color: '#e54c25', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px', borderBottom: '2px solid #e2e8f0', paddingBottom: '8px' }}>
                    Session Summary
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                    <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
                      <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Teacher Name</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', marginTop: '2px' }}>{pdfLog.teacher_name}</div>
                    </div>

                    <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
                      <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Duration</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', marginTop: '2px' }}>{pdfLog.duration}</div>
                    </div>

                    <div style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
                      <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Session Status</div>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: pdfLog.class_status === 'Completed' ? '#059669' : '#dc2626', marginTop: '2px' }}>{pdfLog.class_status}</div>
                    </div>
                  </div>

                  <div style={{ marginTop: '16px', background: '#fffbe6', padding: '12px 16px', borderRadius: '12px', border: '1px solid #fef3c7', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '12px', color: '#92400e', fontWeight: '700', textTransform: 'uppercase' }}>Performance Rating</div>
                    <div style={{ color: '#f59e0b', fontSize: '18px', letterSpacing: '3px', fontWeight: 'bold' }}>
                      {'★'.repeat(pdfLog.rating || 5)}{'☆'.repeat(5 - (pdfLog.rating || 5))}
                      <span style={{ fontSize: '13px', color: '#78350f', marginLeft: '8px' }}>({pdfLog.rating || 5}/5 Stars)</span>
                    </div>
                  </div>
                </div>

                {/* Academic Details Glass Card */}
                <div style={{
                  background: 'rgba(255, 255, 255, 0.85)',
                  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.12)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.9)',
                  borderRadius: '20px',
                  padding: '20px 24px',
                  marginBottom: '5px'
                }}>
                  <div style={{ fontSize: '12px', color: '#e54c25', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px', borderBottom: '2px solid #e2e8f0', paddingBottom: '6px' }}>
                    Academic Breakdown
                  </div>

                  <div style={{ marginBottom: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: '700', textTransform: 'uppercase', marginBottom: '3px' }}>Topic Covered</div>
                    <div style={{ fontSize: '13px', color: '#1e293b', background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', whiteSpace: 'pre-line', lineHeight: 1.35 }}>
                      {pdfLog.topic_covered || 'None specified'}
                    </div>
                  </div>

                  <div style={{ marginBottom: '10px' }}>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: '700', textTransform: 'uppercase', marginBottom: '3px' }}>Assigned Homework</div>
                    <div style={{ fontSize: '13px', color: '#1e293b', background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', whiteSpace: 'pre-line', lineHeight: 1.35 }}>
                      {pdfLog.homework || 'None assigned'}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', color: '#475569', fontWeight: '700', textTransform: 'uppercase', marginBottom: '3px' }}>Teacher Remarks & Notes</div>
                    <div style={{ fontSize: '13px', color: '#1e293b', background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', whiteSpace: 'pre-line', lineHeight: 1.35 }}>
                      {pdfLog.remarks || 'No additional remarks.'}
                    </div>
                  </div>
                </div>

              </div>

              {/* Footer Bar */}
              <div style={{ position: 'relative', marginTop: '0px', paddingBottom: '10px' }}>
                {/* Overlapping Button */}
                <div style={{
                  position: 'absolute',
                  top: '-24px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  backgroundColor: '#e54c25', /* Hide & Seek Orange */
                  color: 'white',
                  padding: '12px 50px',
                  borderRadius: '30px',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  zIndex: 2,
                  borderBottom: '5px solid #c93b18', /* Darker Orange */
                  boxShadow: '0 6px 12px rgba(0,0,0,0.4)'
                }}>
                  Thank you for trusting Hide & Seek
                </div>

                {/* Main Footer Background */}
                <div style={{
                  backgroundColor: '#e54c25', /* Hide & Seek Orange */
                  color: 'white',
                  borderRadius: '30px',
                  padding: '25px 30px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  zIndex: 1,
                  position: 'relative'
                }}>
                  {/* Left side: Socials */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {/* Instagram Icon */}
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
                      {/* Facebook Icon */}
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold' }}>hidenseek.kids</div>
                  </div>

                  {/* Right side: Locations */}
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: '2px' }}>Offline Center</div>
                    <div style={{ fontSize: '13px', fontWeight: 'bold' }}>Calicut | Narikkuni | Palolithazham | Ellettil vattoli</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {isHistoryModalOpen && (
        <div className="modal-overlay" onClick={() => setIsHistoryModalOpen(false)} style={{ zIndex: 1000 }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '800px', width: '95%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h2>Edit History</h2>
              <button className="close-btn" onClick={() => setIsHistoryModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '2rem' }}>
              {loadingHistory ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>Loading history...</div>
              ) : historyLogs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No previous edits found for this class log.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {historyLogs.map((hLog, index) => (
                    <div key={hLog.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.5rem', background: index === 0 ? '#f8fafc' : 'white' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
                        <div>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase' }}>Edited By</span>
                          <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#0f172a' }}>{hLog.changed_by}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase' }}>Timestamp</span>
                          <div style={{ fontSize: '14px', color: '#475569' }}>{new Date(hLog.changed_at).toLocaleString()}</div>
                        </div>
                      </div>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
                        <div><strong style={{color: '#64748b'}}>Teacher:</strong> {hLog.teacher_name}</div>
                        <div><strong style={{color: '#64748b'}}>Date:</strong> {hLog.date}</div>
                        <div><strong style={{color: '#64748b'}}>Topic:</strong> {hLog.topic_covered}</div>
                        <div><strong style={{color: '#64748b'}}>Status:</strong> {hLog.class_status}</div>
                        <div style={{ gridColumn: 'span 2' }}><strong style={{color: '#64748b'}}>Remarks:</strong> {hLog.remarks}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ViewClassLogs;

