import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../App.css'; 

function ViewBasicStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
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
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/basic-users/`);
      if (!response.ok) throw new Error('Failed to fetch basic students');
      const data = await response.json();
      setStudents(data);
    } catch (err) {
      console.error(err);
      setError('Could not load students. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student record?')) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/basic-users/${id}/`, { method: 'DELETE' });
      if (response.ok) {
        setStudents(students.filter(student => student.id !== id));
      } else {
        alert('Failed to delete student.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while trying to delete.');
    }
  };

  const handleEdit = (id) => {
    navigate(`/edit-basic-student/${id}`);
  };

  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

  const filteredStudents = students.filter(student => {
    if (currentUser?.role === 'Head' && currentUser?.place) {
      if (student.place && student.place.toLowerCase() !== currentUser.place.toLowerCase()) {
        return false;
      }
    }
    const term = searchTerm.toLowerCase();
    return (
      student.student_name.toLowerCase().includes(term) ||
      student.subject.toLowerCase().includes(term) ||
      student.class_grade.toLowerCase().includes(term) ||
      (student.place && student.place.toLowerCase().includes(term))
    );
  });

  if (loading) return <div className="page-container"><div className="loading-state">Loading students...</div></div>;
  if (error) return <div className="page-container"><div className="error-state">{error}</div></div>;

  return (
    <div className="page-container table-page-container">
      <div className="table-wrapper" style={{ maxWidth: '100%', width: '100%' }}>
        <div className="table-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Basic Students</h2>
            <p>View, edit, and manage basic student details.</p>
          </div>
          <button 
            className="submit-btn" 
            style={{ width: 'auto', padding: '0.75rem 1.5rem', margin: 0 }}
            onClick={() => navigate('/add-basic-student')}
          >
            + Add Student Details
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
              placeholder="Search by student, class, subject, or place..."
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

        {filteredStudents.length === 0 ? (
          <div className="empty-state">
            <p>No basic student details found.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="student-table" style={{ fontSize: '0.95rem' }}>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Subject</th>
                  <th>Tuition/Remedial</th>
                  <th>Place / Center</th>
                  <th>Class Time</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student.id} className="log-row">
                    <td><div className="student-name">{student.student_name}</div></td>
                    <td>{student.class_grade}</td>
                    <td>{student.subject}</td>
                    <td>{student.tuition_remedial}</td>
                    <td><span style={{ backgroundColor: '#f1f5f9', padding: '4px 8px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: '600', color: '#334155' }}>{student.place || 'Calicut'}</span></td>
                    <td><strong>{student.class_time}</strong></td>
                    <td>
                      <div className="action-buttons" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                        <button className="edit-btn" onClick={() => handleEdit(student.id)} title="Edit">
                          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </button>
                        <button className="delete-btn" onClick={() => handleDelete(student.id)} title="Delete">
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
    </div>
  );
}

export default ViewBasicStudents;

