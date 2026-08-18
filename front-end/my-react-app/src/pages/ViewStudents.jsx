import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import '../App.css'; // Make sure styles are available
import logo from '../assets/yellow.png'; // Use the logo for the PDF

function ViewStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [pdfStudent, setPdfStudent] = useState(null); // The student currently being printed
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAssessor, setFilterAssessor] = useState('');
  const [filterSubject, setFilterSubject] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    fetchStudents();
    const interval = setInterval(() => {
      fetchStudents();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/users/`);
      if (!response.ok) throw new Error('Failed to fetch students');
      const data = await response.json();
      setStudents(data);
    } catch (err) {
      console.error(err);
      setError('Could not load students. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const openStudentDetails = (student) => {
    setSelectedStudent(student);
  };

  const closeStudentDetails = () => {
    setSelectedStudent(null);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this student?')) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/users/${id}/`, { method: 'DELETE' });
      if (response.ok) {
        setStudents(students.filter(s => s.id !== id));
        if (selectedStudent && selectedStudent.id === id) {
          setSelectedStudent(null);
        }
      } else {
        alert('Failed to delete student.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while trying to delete.');
    }
  };

  const handleEdit = (e, id) => {
    e.stopPropagation();
    navigate(`/edit/${id}`);
  };

  const handleDownloadPDF = async (e, student) => {
    e.stopPropagation();
    setPdfStudent(student);
    setIsGeneratingPdf(true);

    // Wait for state update and DOM render of the hidden PDF element
    setTimeout(async () => {
      const element = document.getElementById('pdf-report-container');
      if (!element) {
        setIsGeneratingPdf(false);
        setPdfStudent(null);
        return;
      }

      try {
        const pages = document.querySelectorAll('.pdf-page-section');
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
        pdf.save(`${student.student_name}_Assessment_Result.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Failed to generate PDF.');
      } finally {
        setIsGeneratingPdf(false);
        setPdfStudent(null);
      }
    }, 500); // give DOM half a second to render fonts & layouts fully
  };

  const getScoreDescription = (value, scaleType = 'academic') => {
    if (scaleType === 'behaviour') {
      switch (value) {
        case 1: return 'Needs Full Support';
        case 2: return 'Needs Regular support';
        case 3: return 'Improving';
        case 4: return 'Doing well';
        case 5: return 'Excellent';
        default: return 'Not Assessed';
      }
    }
    if (scaleType === 'cognitive') {
      switch (value) {
        case 1: return 'Needs Full Support';
        case 2: return 'Needs Regular Support';
        case 3: return 'Improving';
        case 4: return 'Age Appropriate';
        case 5: return 'Advanced';
        default: return 'Not Assessed';
      }
    }
    if (scaleType === 'communication') {
      switch (value) {
        case 1: return 'Needs Full Support';
        case 2: return 'Needs Regular Support';
        case 3: return 'Improving';
        case 4: return 'Communicates Well';
        case 5: return 'Excellent Communication';
        default: return 'Not Assessed';
      }
    }
    switch (value) {
      case 0: return 'Foundation Support ';
      case 1: return 'Extensive Support ';
      case 2: return 'Moderate Support ';
      case 3: return 'Regular Support ';
      case 4: return 'Minimal Support ';
      case 5: return 'Independent Learning ';
      default: return 'Not Assessed';
    }
  };

  const renderScoreGroup = (title, items, scaleType = 'academic') => (
    <div className="score-group" style={{ marginBottom: '1.5rem' }}>
      <h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.25rem' }}>{title}</h4>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.5rem' }}>
        {items.map((item, idx) => {
          let color = '#9ca3af';
          if (item.value >= 0) {
            if (scaleType === 'behaviour' || scaleType === 'cognitive' || scaleType === 'communication') color = item.value >= 4 ? '#059669' : item.value >= 3 ? '#d97706' : '#dc2626';
            else color = item.value >= 4 ? '#059669' : item.value >= 2 ? '#d97706' : '#dc2626';
          }
          return (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0.75rem', backgroundColor: '#f9fafb', borderRadius: '6px', border: '1px solid #f3f4f6' }}>
              <span style={{ fontSize: '0.9rem', color: '#4b5563', fontWeight: '500' }}>{item.label}</span>
              <span style={{
                fontSize: '0.85rem',
                color: color,
                fontWeight: '600',
                backgroundColor: 'white',
                padding: '0.15rem 0.6rem',
                borderRadius: '99px',
                border: '1px solid #e5e7eb'
              }}>
                {getScoreDescription(item.value, scaleType)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderPdfScoreRow = (label, value, scaleType = 'academic') => {
    const score = value !== null && value !== undefined ? value : -1;
    if (score < 0) return null;

    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
          <div style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#000000' }}></div>
          <span style={{ fontSize: '11px', color: '#334155', fontWeight: '600', letterSpacing: '0.1px' }}>{label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flex: 1 }}>
          <div style={{
            fontSize: '10px',
            fontWeight: '600',
            color: '#166534',
            backgroundColor: '#f0fdf4',
            border: `1px solid #bbf7d0`,
            padding: '4px 10px',
            borderRadius: '12px',
            textAlign: 'center',
            letterSpacing: '0.2px',
            width: '160px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
            lineHeight: '1.2'
          }}>
            {getScoreDescription(score, scaleType)}
          </div>
        </div>
      </div>
    );
  };

  const renderPdfScoreGroup = (title, items, scaleType = 'academic', isFullRow = false) => {
    const validItems = items.filter(item => {
      const score = item.value !== null && item.value !== undefined ? item.value : -1;
      return score >= 0;
    });

    if (validItems.length === 0) return null;

    if (isFullRow) {
      return (
        <div style={{
          marginBottom: '25px',
          padding: '25px',
          background: 'rgba(255, 255, 255, 0.45)',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.6)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <h4 style={{ fontSize: '13px', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #0ba355', paddingBottom: '6px', margin: '0', display: 'inline-block', fontWeight: '800' }}>{title}</h4>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: '40px', rowGap: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {validItems.slice(0, Math.ceil(validItems.length / 2)).map((item, idx) => (
                <div key={`col1-${idx}`}>{renderPdfScoreRow(item.label, item.value, scaleType)}</div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {validItems.slice(Math.ceil(validItems.length / 2)).map((item, idx) => (
                <div key={`col2-${idx}`}>{renderPdfScoreRow(item.label, item.value, scaleType)}</div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={{
        marginBottom: '20px',
        padding: '20px',
        background: 'rgba(255, 255, 255, 0.45)',
        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        borderRadius: '16px',
        border: '1px solid rgba(255, 255, 255, 0.6)'
      }}>
        <div style={{ marginBottom: '12px' }}>
          <h4 style={{ fontSize: '12px', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #0ba355', paddingBottom: '6px', margin: '0', display: 'inline-block', fontWeight: '800' }}>{title}</h4>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {validItems.map((item, idx) => (
            <div key={idx}>{renderPdfScoreRow(item.label, item.value, scaleType)}</div>
          ))}
        </div>
      </div>
    );
  };

  const uniqueAssessors = [...new Set(students.map(s => s.assessed_by).filter(Boolean))];
  const uniqueSubjects = [...new Set(students.map(s => s.medium).filter(Boolean))];

  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

  const filteredStudents = students.filter(student => {
    if (currentUser?.role === 'Head' && currentUser?.place) {
      if (student.place && student.place.toLowerCase() !== currentUser.place.toLowerCase()) {
        return false;
      }
    }
    const matchesName = student.student_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAssessor = filterAssessor === '' || student.assessed_by === filterAssessor;
    const matchesSubject = filterSubject === '' || student.medium === filterSubject;
    return matchesName && matchesAssessor && matchesSubject;
  });

  if (loading) return <div className="page-container"><div className="loading-state">Loading students...</div></div>;
  if (error) return <div className="page-container"><div className="error-state">{error}</div></div>;

  return (
    <div className="page-container table-page-container">
      {isGeneratingPdf && (
        <div className="pdf-loading-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', fontWeight: 'bold' }}>Generating PDF, please wait...</div>
        </div>
      )}

      <div className="table-wrapper" style={{ maxWidth: '100%', width: '100%' }}>
        <div className="table-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Registered Students</h2>
            <p>Click on any student to view their full details and assessment information.</p>
          </div>
          <button
            className="submit-btn"
            style={{ width: 'auto', padding: '0.75rem 1.5rem', margin: 0 }}
            onClick={() => navigate('/register')}
          >
            + Register Student
          </button>
        </div>

        {students.length > 0 && (
          <div className="filters-container" style={{
            display: 'flex',
            gap: '1rem',
            marginBottom: '2rem',
            flexWrap: 'wrap',
            background: 'white',
            padding: '1.25rem',
            borderRadius: '12px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
            border: '1px solid #f3f4f6',
            alignItems: 'center'
          }}>
            <div style={{
              flex: '1 1 300px',
              position: 'relative',
              display: 'flex',
              alignItems: 'center'
            }}>
              <svg width="20" height="20" fill="none" stroke="#9ca3af" viewBox="0 0 24 24" style={{ position: 'absolute', left: '12px' }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
              <input
                type="text"
                placeholder="Search student by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem 0.75rem 2.5rem',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  backgroundColor: '#f9fafb',
                  fontSize: '0.95rem',
                  color: '#1f2937',
                  transition: 'all 0.2s',
                  outline: 'none',
                }}
                onFocus={(e) => { e.target.style.borderColor = '#0ba355'; e.target.style.boxShadow = '0 0 0 3px rgba(11, 163, 85, 0.1)'; e.target.style.backgroundColor = 'white'; }}
                onBlur={(e) => { e.target.style.borderColor = '#e5e7eb'; e.target.style.boxShadow = 'none'; e.target.style.backgroundColor = '#f9fafb'; }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', flex: '1 1 auto', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1 1 200px' }}>
                <svg width="18" height="18" fill="none" stroke="#9ca3af" viewBox="0 0 24 24" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                </svg>
                <select
                  value={filterAssessor}
                  onChange={(e) => setFilterAssessor(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 2.5rem',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    backgroundColor: '#f9fafb',
                    fontSize: '0.95rem',
                    color: '#4b5563',
                    appearance: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    outline: 'none'
                  }}
                  onFocus={(e) => { e.target.style.borderColor = '#0ba355'; e.target.style.backgroundColor = 'white'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#e5e7eb'; e.target.style.backgroundColor = '#f9fafb'; }}
                >
                  <option value="">All Assessors</option>
                  {uniqueAssessors.map((assessor, idx) => (
                    <option key={idx} value={assessor}>{assessor}</option>
                  ))}
                </select>
                <svg width="16" height="16" fill="none" stroke="#9ca3af" viewBox="0 0 24 24" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>

              <div style={{ position: 'relative', flex: '1 1 200px' }}>
                <svg width="18" height="18" fill="none" stroke="#9ca3af" viewBox="0 0 24 24" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
                </svg>
                <select
                  value={filterSubject}
                  onChange={(e) => setFilterSubject(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 2.5rem',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    backgroundColor: '#f9fafb',
                    fontSize: '0.95rem',
                    color: '#4b5563',
                    appearance: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    outline: 'none'
                  }}
                  onFocus={(e) => { e.target.style.borderColor = '#0ba355'; e.target.style.backgroundColor = 'white'; }}
                  onBlur={(e) => { e.target.style.borderColor = '#e5e7eb'; e.target.style.backgroundColor = '#f9fafb'; }}
                >
                  <option value="">All Subjects</option>
                  {uniqueSubjects.map((subject, idx) => (
                    <option key={idx} value={subject}>{subject}</option>
                  ))}
                </select>
                <svg width="16" height="16" fill="none" stroke="#9ca3af" viewBox="0 0 24 24" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </div>
            </div>


          </div>
        )}

        {filteredStudents.length === 0 ? (
          <div className="empty-state">
            <p>No students found. Go to the Registration page to add some!</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="student-table" style={{ fontSize: '0.95rem' }}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Subject</th>
                  <th>Class</th>
                  <th>Assessed_by</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student.id} onClick={() => openStudentDetails(student)} className="clickable-row">
                    <td>
                      <div className="student-name">
                        {student.student_name}
                      </div>
                    </td>
                    <td>{student.medium}</td>
                    <td>
                      <span className="course-badge">{student.class_grade}</span>
                    </td>
                    <td>{student.assessed_by}</td>
                    <td>
                      <div className="action-buttons" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <button className="edit-btn" onClick={(e) => handleEdit(e, student.id)} title="Edit">
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </button>
                        <button className="delete-btn" style={{ color: '#0284c7', borderColor: '#bae6fd' }} onClick={(e) => handleDownloadPDF(e, student)} title="Download PDF">
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                        </button>
                        <button className="delete-btn" onClick={(e) => handleDelete(e, student.id)} title="Delete">
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student Details Modal */}
      {selectedStudent && (
        <div className="modal-overlay" onClick={closeStudentDetails}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '800px', width: '95%' }}>
            <div className="modal-header">
              <h2>Student Profile & Assessment</h2>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <button className="edit-btn" onClick={(e) => handleEdit(e, selectedStudent.id)}>Edit Student</button>
                <button className="delete-btn" style={{ color: '#0284c7', borderColor: '#bae6fd' }} onClick={(e) => handleDownloadPDF(e, selectedStudent)}>Download PDF</button>
                <button className="close-btn" onClick={closeStudentDetails}>&times;</button>
              </div>
            </div>

            <div className="modal-body" style={{ padding: '2rem' }}>
              <div className="detail-section">
                <h3>Basic Information</h3>
                <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
                  <div className="detail-item"><span className="detail-label">Name</span><span className="detail-value">{selectedStudent.student_name}</span></div>
                  <div className="detail-item"><span className="detail-label">Age</span><span className="detail-value">{selectedStudent.age}</span></div>
                  <div className="detail-item"><span className="detail-label">Date of Birth</span><span className="detail-value">{selectedStudent.date_of_birth || 'N/A'}</span></div>
                  <div className="detail-item"><span className="detail-label">Gender</span><span className="detail-value">{selectedStudent.gender}</span></div>
                  <div className="detail-item"><span className="detail-label">Class/Grade</span><span className="detail-value">{selectedStudent.class_grade}</span></div>
                  <div className="detail-item"><span className="detail-label">Medium</span><span className="detail-value">{selectedStudent.medium}</span></div>
                  <div className="detail-item"><span className="detail-label">School</span><span className="detail-value">{selectedStudent.school}</span></div>
                  <div className="detail-item"><span className="detail-label">Parent/Guardian</span><span className="detail-value">{selectedStudent.parent_guardian}</span></div>
                  <div className="detail-item"><span className="detail-label">Contact</span><span className="detail-value">{selectedStudent.contact_number}</span></div>
                </div>
              </div>

              <div className="detail-section" style={{ marginTop: '2.5rem' }}>
                <h3>Development Skills</h3>

                {renderScoreGroup('1. Behaviour & Attention', [
                  { label: 'Eye Contact', value: selectedStudent.beh_eye_contact },
                  { label: 'Sitting Tolerance', value: selectedStudent.beh_sitting_tolerance },
                  { label: 'Attention & Concentration', value: selectedStudent.beh_attention_concentration },
                  { label: 'Following Instructions', value: selectedStudent.beh_following_instructions }
                ], 'behaviour')}

                {renderScoreGroup('2. Cognitive Skills', [
                  { label: 'Memory', value: selectedStudent.cog_memory },
                  { label: 'Logical Thinking', value: selectedStudent.cog_logical_thinking },
                  { label: 'Problem Solving', value: selectedStudent.cog_problem_solving },
                  { label: 'Visual Perception', value: selectedStudent.cog_visual_perception },
                  { label: 'Pattern Recognition', value: selectedStudent.cog_pattern_recognition }
                ], 'cognitive')}

                {renderScoreGroup('3. Communication Skills', [
                  { label: 'Listening', value: selectedStudent.com_listening },
                  { label: 'Speaking', value: selectedStudent.com_speaking },
                  { label: 'Understanding Instructions', value: selectedStudent.com_understanding_instructions },
                  { label: 'Answering Questions', value: selectedStudent.com_answering_questions },
                  { label: 'Social Interaction', value: selectedStudent.com_social_interaction }
                ], 'communication')}
              </div>

              <div className="detail-section" style={{ marginTop: '2.5rem' }}>
                <h3>Academic Skills</h3>

                {renderScoreGroup('1. English', [
                  { label: 'Alphabet Recognition', value: selectedStudent.eng_alphabet_recognition },
                  { label: 'Phonics Awareness', value: selectedStudent.eng_phonics_awareness },
                  { label: 'Reading', value: selectedStudent.eng_reading },
                  { label: 'Writing', value: selectedStudent.eng_writing },
                  { label: 'Dictation', value: selectedStudent.eng_dictation },
                  { label: 'Vocabulary', value: selectedStudent.eng_vocabulary },
                  { label: 'Sentence Formation', value: selectedStudent.eng_sentence_formation }
                ])}

                {renderScoreGroup('2. Malayalam', [
                  { label: 'Letter Recognition', value: selectedStudent.mal_letter_recognition },
                  { label: 'Reading', value: selectedStudent.mal_reading },
                  { label: 'Writing', value: selectedStudent.mal_writing },
                  { label: 'Dictation', value: selectedStudent.mal_dictation }
                ])}

                {renderScoreGroup('3. Arabic', [
                  { label: 'Letter Recognition', value: selectedStudent.ara_letter_recognition },
                  { label: 'Reading', value: selectedStudent.ara_reading },
                  { label: 'Writing', value: selectedStudent.ara_writing },
                  { label: 'Dictation', value: selectedStudent.ara_dictation }
                ])}

                {renderScoreGroup('4. Hindi', [
                  { label: 'Letter Recognition', value: selectedStudent.hin_letter_recognition },
                  { label: 'Reading', value: selectedStudent.hin_reading },
                  { label: 'Writing', value: selectedStudent.hin_writing },
                  { label: 'Dictation', value: selectedStudent.hin_dictation }
                ])}

                {renderScoreGroup('5. Mathematics', [
                  { label: 'Number Recognition', value: selectedStudent.math_number_recognition },
                  { label: 'Number Writing', value: selectedStudent.math_number_writing },
                  { label: 'Counting', value: selectedStudent.math_counting },
                  { label: 'Backward Counting', value: selectedStudent.math_backward_counting },
                  { label: 'Before & After Numbers', value: selectedStudent.math_before_after_numbers },
                  { label: 'Missing Numbers', value: selectedStudent.math_missing_numbers }
                ])}

                {renderScoreGroup('Basic Mathematical Skills', [
                  { label: 'Addition', value: selectedStudent.math_addition },
                  { label: 'Subtraction', value: selectedStudent.math_subtraction },
                  { label: 'Multiplication', value: selectedStudent.math_multiplication },
                  { label: 'Division', value: selectedStudent.math_division }
                ])}
              </div>

              <div className="detail-section" style={{ marginTop: '2.5rem' }}>
                <h3>Analysis & Recommendations</h3>
                <div style={{ marginBottom: '1.5rem' }}><h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>8. Student Strengths</h4><div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px' }}>{selectedStudent.strengths || 'None specified'}</div></div>
                <div style={{ marginBottom: '1.5rem' }}><h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>9. Areas Needing Improvement</h4><div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px' }}>{selectedStudent.areas_needing_improvement || 'None specified'}</div></div>
                <div style={{ marginBottom: '1.5rem' }}><h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>10. Recommended Interventions</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {[
                      { key: 'int_remedial_education', label: 'Remedial Education' }, { key: 'int_reading_enhancement', label: 'Reading Enhancement' }, { key: 'int_writing_development', label: 'Writing Development' }, { key: 'int_phonics_training', label: 'Phonics Training' }, { key: 'int_number_skill_development', label: 'Number Skill Development' }, { key: 'int_cognitive_skill_training', label: 'Cognitive Skill Training' }, { key: 'int_communication_skill_training', label: 'Communication Skill Training' }, { key: 'int_behaviour_management', label: 'Behaviour Management' }, { key: 'int_parent_guidance', label: 'Parent Guidance' }, { key: 'int_iep', label: 'IEP' },
                    ].filter(int => selectedStudent[int.key]).map(int => <span key={int.key} style={{ backgroundColor: '#d1fae5', color: '#065f46', padding: '0.25rem 0.75rem', borderRadius: '99px', fontSize: '0.85rem', fontWeight: '500' }}>✓ {int.label}</span>)}
                  </div>
                </div>
                <div style={{ marginBottom: '1.5rem' }}><h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>11. Home Support Recommendations</h4><div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px' }}>{selectedStudent.home_support_recommendations || 'None specified'}</div></div>
                <div><h4 style={{ fontSize: '0.95rem', color: '#4b5563', marginBottom: '0.5rem' }}>12. Overall Assessment Summary</h4><div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '6px' }}>{selectedStudent.overall_assessment_summary || 'None specified'}</div></div>
              </div>

              <div className="detail-section" style={{ marginTop: '2.5rem' }}>
                <h3>Assessor Details</h3>
                <div className="detail-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
                  <div className="detail-item"><span className="detail-label">Assessed By</span><span className="detail-value">{selectedStudent.assessed_by || 'N/A'}</span></div>
                  <div className="detail-item"><span className="detail-label">Designation</span><span className="detail-value">{selectedStudent.assessor_designation || 'N/A'}</span></div>
                  <div className="detail-item"><span className="detail-label">Signature</span><span className="detail-value" style={{ fontFamily: 'cursive', color: '#4f46e5' }}>{selectedStudent.assessor_signature || 'N/A'}</span></div>
                  <div className="detail-item"><span className="detail-label">Assessment Date</span><span className="detail-value">{selectedStudent.assessment_date || 'N/A'}</span></div>
                  <div className="detail-item"><span className="detail-label">Mode</span><span className="detail-value">{selectedStudent.assessment_mode}</span></div>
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
              Generating Assessment PDF...
            </h3>
            <p style={{ margin: 0, color: '#64748b', fontSize: '13px', lineHeight: 1.4 }}>
              Creating your official assessment report card. Please wait a moment.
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

      {/* Hidden A4 PDF Container */}
      {pdfStudent && (
        <div style={{ position: 'absolute', top: '-15000px', left: '-15000px' }}>
          <div id="pdf-report-container">
            {/* PAGE 1 */}
            <div className="pdf-page-section" style={{
              width: '210mm',
              minHeight: '297mm',
              background: '#e3e5e8ff',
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
                height: '290px',
                backgroundColor: '#0ba355',
                borderRadius: '70px',
                zIndex: 0
              }}></div>

              {/* Content Container Page 1 */}
              <div style={{ position: 'relative', zIndex: 1, padding: '60px 60px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', marginBottom: '10px' }}>
                  {/* Left Side */}
                  <div>
                    <div style={{ marginLeft: '25px' }}>
                      <div style={{ fontSize: '11px', opacity: 0.9, marginBottom: '2px' }}>Assessment Date</div>
                      <div style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '15px' }}>{pdfStudent.assessment_date}</div>
                    </div>

                    <div style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.22)',
                      borderRadius: '24px',
                      padding: '25px',
                      width: '320px'
                    }}>
                      <div style={{ fontSize: '14px', opacity: 0.9 }}>Assessment For</div>
                      <div style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '10px', letterSpacing: '0.5px' }}>{pdfStudent.student_name}</div>
                      <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>Age: {pdfStudent.age} | Grade: {pdfStudent.class_grade}</div>
                      <div style={{ fontSize: '13px', opacity: 0.9 }}>Parent: {pdfStudent.parent_guardian}</div>
                    </div>
                  </div>

                  {/* Right Side */}
                  <div style={{ textAlign: 'right', marginTop: '-45px' }}>
                    <div style={{ marginBottom: '0px', marginTop: '-10px' }}>
                      <img src={logo} alt="Logo" style={{ height: '160px', objectFit: 'contain' }} />
                    </div>

                    <div style={{ marginRight: '15px', marginTop: '-15px' }}>
                      <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '2px' }}>Assessor</div>
                      <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '15px' }}>{pdfStudent.assessed_by || 'N/A'}</div>

                      <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '2px' }}>Mode</div>
                      <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{pdfStudent.assessment_mode}</div>
                    </div>
                  </div>
                </div>

                {/* Scores Container */}
                <div style={{
                  marginTop: '70px',
                  marginBottom: '20px',
                  padding: '0 10px'
                }}>

                  <h3 style={{ fontSize: '14px', margin: '0 0 15px 0', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <svg width="18" height="18" fill="none" stroke="#0ba355" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
                    Detailed Skill Analysis
                  </h3>

                  {renderPdfScoreGroup('1. Behaviour & Attention', [
                    { label: 'Eye Contact', value: pdfStudent.beh_eye_contact },
                    { label: 'Sitting Tolerance', value: pdfStudent.beh_sitting_tolerance },
                    { label: 'Attention', value: pdfStudent.beh_attention_concentration },
                    { label: 'Following Instructions', value: pdfStudent.beh_following_instructions }
                  ], 'behaviour', true)}

                  {renderPdfScoreGroup('2. Cognitive Skills', [
                    { label: 'Memory', value: pdfStudent.cog_memory },
                    { label: 'Logical Thinking', value: pdfStudent.cog_logical_thinking },
                    { label: 'Problem Solving', value: pdfStudent.cog_problem_solving },
                    { label: 'Visual Perception', value: pdfStudent.cog_visual_perception },
                    { label: 'Pattern Recognition', value: pdfStudent.cog_pattern_recognition }
                  ], 'cognitive', true)}

                  {renderPdfScoreGroup('3. Communication Skills', [
                    { label: 'Listening', value: pdfStudent.com_listening },
                    { label: 'Speaking', value: pdfStudent.com_speaking },
                    { label: 'Understanding', value: pdfStudent.com_understanding_instructions },
                    { label: 'Answering', value: pdfStudent.com_answering_questions },
                    { label: 'Social Interaction', value: pdfStudent.com_social_interaction }
                  ], 'communication', true)}
                </div> {/* End Floating Card Page 1 */}
              </div> {/* End Content Container Page 1 */}
            </div> {/* End Page 1 */}

            {/* DYNAMIC PAGES FOR ACADEMIC & STRENGTHS */}
            {(() => {
              const academicGroups = [
                {
                  title: '4. English Language',
                  items: [
                    { label: 'Alphabet Recognition', value: pdfStudent.eng_alphabet_recognition },
                    { label: 'Phonics Awareness', value: pdfStudent.eng_phonics_awareness },
                    { label: 'Reading', value: pdfStudent.eng_reading },
                    { label: 'Writing', value: pdfStudent.eng_writing },
                    { label: 'Dictation', value: pdfStudent.eng_dictation },
                    { label: 'Vocabulary', value: pdfStudent.eng_vocabulary },
                    { label: 'Sentence Formation', value: pdfStudent.eng_sentence_formation }
                  ]
                },
                {
                  title: '5. Malayalam',
                  items: [
                    { label: 'Letter Recognition', value: pdfStudent.mal_letter_recognition },
                    { label: 'Reading', value: pdfStudent.mal_reading },
                    { label: 'Writing', value: pdfStudent.mal_writing },
                    { label: 'Dictation', value: pdfStudent.mal_dictation }
                  ]
                },
                {
                  title: '6. Arabic',
                  items: [
                    { label: 'Letter Recognition', value: pdfStudent.ara_letter_recognition },
                    { label: 'Reading', value: pdfStudent.ara_reading },
                    { label: 'Writing', value: pdfStudent.ara_writing },
                    { label: 'Dictation', value: pdfStudent.ara_dictation }
                  ]
                },
                {
                  title: '7. Hindi',
                  items: [
                    { label: 'Letter Recognition', value: pdfStudent.hin_letter_recognition },
                    { label: 'Reading', value: pdfStudent.hin_reading },
                    { label: 'Writing', value: pdfStudent.hin_writing },
                    { label: 'Dictation', value: pdfStudent.hin_dictation }
                  ]
                },
                {
                  title: '8. Mathematics',
                  items: [
                    { label: 'Number Recognition', value: pdfStudent.math_number_recognition },
                    { label: 'Number Writing', value: pdfStudent.math_number_writing },
                    { label: 'Counting', value: pdfStudent.math_counting },
                    { label: 'Backward Counting', value: pdfStudent.math_backward_counting },
                    { label: 'Before & After Numbers', value: pdfStudent.math_before_after_numbers },
                    { label: 'Missing Numbers', value: pdfStudent.math_missing_numbers }
                  ]
                },
                {
                  title: 'Basic Mathematical Skills',
                  items: [
                    { label: 'Addition', value: pdfStudent.math_addition },
                    { label: 'Subtraction', value: pdfStudent.math_subtraction },
                    { label: 'Multiplication', value: pdfStudent.math_multiplication },
                    { label: 'Division', value: pdfStudent.math_division }
                  ]
                }
              ].map(g => ({ ...g, validItems: g.items.filter(i => (i.value !== null && i.value !== undefined ? i.value : -1) >= 0) }))
                .filter(g => g.validItems.length > 0);

              const pages = [];
              let currentPage = [];
              let currentHeight = 0;
              const MAX_HEIGHT = 850; // safe max height per page in pixels

              academicGroups.forEach(g => {
                const estimatedHeight = 95 + (Math.ceil(g.validItems.length / 2) * 25);
                if (currentHeight + estimatedHeight > MAX_HEIGHT && currentPage.length > 0) {
                  pages.push(currentPage);
                  currentPage = [];
                  currentHeight = 0;
                }
                currentPage.push({ type: 'academic', data: g });
                currentHeight += estimatedHeight;
              });

              // Strengths & Interventions block estimated height ~280px
              if (currentHeight + 280 > MAX_HEIGHT && currentPage.length > 0) {
                pages.push(currentPage);
                currentPage = [];
                currentHeight = 0;
              }
              currentPage.push({ type: 'strengths' });
              currentHeight += 280;

              // Summary & Footer block estimated height ~180px
              if (currentHeight + 180 > MAX_HEIGHT && currentPage.length > 0) {
                pages.push(currentPage);
                currentPage = [];
                currentHeight = 0;
              }
              currentPage.push({ type: 'summary' });

              pages.push(currentPage);

              return pages.map((pageBlocks, pageIndex) => (
                <div key={`dynamic-page-${pageIndex}`} className="pdf-page-section" style={{
                  width: '210mm',
                  minHeight: '297mm',
                  background: '#e3e5e8ff',
                  boxSizing: 'border-box',
                  fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
                  color: '#1e293b',
                  position: 'relative',
                  overflow: 'hidden',
                  padding: '40px'
                }}>
                  {pageBlocks.some(b => b.type === 'academic') && (
                    <div style={{ marginBottom: '5px' }}>
                      {pageBlocks.filter(b => b.type === 'academic').map((block, idx) => (
                        <div key={`academic-${idx}`}>
                          {renderPdfScoreGroup(block.data.title, block.data.items, 'academic', true)}
                        </div>
                      ))}
                    </div>
                  )}

                  {pageBlocks.some(b => b.type === 'strengths') && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px', marginBottom: '20px' }}>
                      <div style={{
                        background: 'rgba(255, 255, 255, 0.45)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.6)',
                        borderRadius: '16px',
                        padding: '25px'
                      }}>
                        <h4 style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 15px 0' }}>Strengths & Improvements</h4>

                        <div style={{ marginBottom: '15px' }}>
                          <div style={{ fontSize: '10px', color: '#475569', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Notable Strengths</div>
                          <div style={{ fontSize: '11px', color: '#334155', whiteSpace: 'pre-line', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>{pdfStudent.strengths || 'No specific strengths recorded.'}</div>
                        </div>

                        <div>
                          <div style={{ fontSize: '10px', color: '#475569', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Areas Needing Attention</div>
                          <div style={{ fontSize: '11px', color: '#334155', whiteSpace: 'pre-line', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>{pdfStudent.areas_needing_improvement || 'No specific areas recorded.'}</div>
                        </div>
                      </div>

                      <div style={{
                        background: 'rgba(255, 255, 255, 0.45)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.6)',
                        borderRadius: '16px',
                        padding: '25px'
                      }}>
                        <h4 style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 15px 0' }}>Action Plan / Interventions</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {[
                            { key: 'int_remedial_education', label: 'Remedial Ed.' }, { key: 'int_reading_enhancement', label: 'Reading' }, { key: 'int_writing_development', label: 'Writing' }, { key: 'int_phonics_training', label: 'Phonics' }, { key: 'int_number_skill_development', label: 'Math Skills' }, { key: 'int_cognitive_skill_training', label: 'Cognitive' }, { key: 'int_communication_skill_training', label: 'Communication' }, { key: 'int_behaviour_management', label: 'Behaviour' }, { key: 'int_parent_guidance', label: 'Parent Guidance' }, { key: 'int_iep', label: 'IEP' },
                          ].filter(int => pdfStudent[int.key]).map(int => (
                            <span key={int.key} style={{ background: '#f1f5f9', color: '#334155', padding: '6px 12px', borderRadius: '6px', fontSize: '10px', fontWeight: '600', letterSpacing: '0.5px', border: '1px solid #cbd5e1' }}>
                              ✓ {int.label}
                            </span>
                          ))}
                          {![
                            'int_remedial_education', 'int_reading_enhancement', 'int_writing_development', 'int_phonics_training',
                            'int_number_skill_development', 'int_cognitive_skill_training', 'int_communication_skill_training',
                            'int_behaviour_management', 'int_parent_guidance', 'int_iep'
                          ].some(key => pdfStudent[key]) && <span style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic' }}>No specific interventions requested.</span>}
                        </div>
                      </div>
                    </div>
                  )}

                  {pageBlocks.some(b => b.type === 'summary') && (
                    <>
                      {/* Summary */}
                      <div style={{
                        background: 'rgba(255, 255, 255, 0.45)',
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.6)',
                        borderRadius: '16px',
                        padding: '25px',
                        marginBottom: '30px'
                      }}>
                        <h4 style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 10px 0' }}>Overall Assessment Summary & Home Recommendations</h4>
                        <div style={{ fontSize: '11px', color: '#334155', whiteSpace: 'pre-line', lineHeight: '1.6' }}>{pdfStudent.overall_assessment_summary || 'Pending final review.'}</div>
                      </div>


                      {/* Footer Bar */}
                      <div style={{ position: 'relative', marginTop: '50px', paddingBottom: '20px' }}>
                        {/* Overlapping Button */}
                        <div style={{
                          position: 'absolute',
                          top: '-24px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          backgroundColor: '#0ba355',
                          color: 'white',
                          padding: '12px 50px',
                          borderRadius: '30px',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          zIndex: 2,
                          borderBottom: '5px solid #055e2f',
                          boxShadow: '0 6px 12px rgba(0,0,0,0.4)'
                        }}>
                          Thank you for trusting Hide & Seek
                        </div>

                        {/* Main Footer Background */}
                        <div style={{
                          backgroundColor: '#0ba355',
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
                    </>
                  )}
                </div>
              ));
            })()}

          </div> {/* End pdf-report-container */}
        </div>
      )}
    </div>
  );
}

export default ViewStudents;

