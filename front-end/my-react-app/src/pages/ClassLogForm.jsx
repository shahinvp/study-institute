import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

function ClassLogForm() {
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    teacher_name: currentUser.full_name || '',
    student_name: '',
    class_grade: '',
    subject: '',
    tuition_remedial: 'Tuition',
    place: currentUser.place && currentUser.place !== 'All Centers' ? currentUser.place : 'Calicut',
    duration: '',
    topic_covered: '',
    homework: '',
    class_status: 'Completed',
    remarks: '',
    rating: 5
  });

  const [hoverRating, setHoverRating] = useState(0);
  const [status, setStatus] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();
  const [existingStudents, setExistingStudents] = useState([]);

  useEffect(() => {
    fetchExistingStudents();
    if (id) {
      setIsEditing(true);
      fetchLogData(id);
    }
  }, [id]);

  const fetchExistingStudents = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/basic-users/`);
      if (response.ok) {
        const data = await response.json();
        setExistingStudents(data);
      }
    } catch (error) {
      console.error('Failed to fetch existing basic students', error);
    }
  };

  const fetchLogData = async (logId) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/class-logs/${logId}/`);
      if (response.ok) {
        const data = await response.json();
        setFormData(data);
      } else {
        setStatus('Error: Could not load class log for editing.');
      }
    } catch (error) {
      setStatus('Network error while loading class log data.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleStudentNameChange = (e) => {
    const selectedName = e.target.value;
    const student = existingStudents.find(s => s.student_name === selectedName);
    
    if (student) {
      setFormData(prev => ({
        ...prev,
        student_name: selectedName,
        class_grade: student.class_grade || prev.class_grade,
        subject: student.subject || prev.subject,
        tuition_remedial: student.tuition_remedial || prev.tuition_remedial,
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        student_name: selectedName
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.homework || !formData.homework.trim()) {
      setStatus('Error: Home Work is required.');
      return;
    }
    setStatus(isEditing ? 'Updating...' : 'Submitting...');
    try {
      const url = isEditing
        ? `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/class-logs/${id}/`
        : `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/class-logs/`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setStatus(isEditing ? 'Success! Class log updated. Redirecting...' : 'Success! Class log created. Redirecting...');
        setTimeout(() => {
          navigate('/view-logs');
        }, 1500);
      } else {
        const errorData = await response.json();
        setStatus(`Error: ${JSON.stringify(errorData)}`);
      }
    } catch (error) {
      console.error(error);
      setStatus('Network error. Please make sure the server is running.');
    }
  };

  return (
    <div className="page-container">
      <div className="form-wrapper" style={{ maxWidth: '800px' }}>
        <button 
          type="button" 
          onClick={() => navigate('/view-logs')} 
          style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '0.95rem', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: 0 }}
        >
          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back
        </button>
        <div className="form-header">
          <h1>{isEditing ? 'Edit Class Log' : 'Daily Class Log'}</h1>
          <p>{isEditing ? 'Update the details for this class session.' : 'Fill out the form below to record a class session.'}</p>
        </div>

        <form onSubmit={handleSubmit} className="student-form">
          <div className="section-title">Session Details</div>

          <div className="form-row">
            <div className="form-group">
              <label>Date <span style={{color: 'red'}}>*</span></label>
              <input type="date" name="date" value={formData.date} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Teacher's Name <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="teacher_name" value={formData.teacher_name} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Student's Name <span style={{color: 'red'}}>*</span></label>
              <select name="student_name" value={formData.student_name} onChange={handleStudentNameChange} className="form-control" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', backgroundColor: 'white' }} required>
                <option value="">-- Select a Student --</option>
                {existingStudents.map((student, idx) => (
                  <option key={student.id || idx} value={student.student_name}>{student.student_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Class/Grade <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="class_grade" value={formData.class_grade} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Subject <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="subject" value={formData.subject} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Duration <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="duration" value={formData.duration} onChange={handleChange} placeholder="e.g., 1 hour, 45 mins" required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Center Location <span style={{color: 'red'}}>*</span></label>
              <select name="place" value={formData.place} onChange={handleChange} className="form-control" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', backgroundColor: 'white' }} required>
                <option value="Calicut">Calicut</option>
                <option value="Narikkuni">Narikkuni</option>
                <option value="Palolithazham">Palolithazham</option>
                <option value="Ellettil Vattoly">Ellettil Vattoly</option>
                <option value="Online">Online</option>
              </select>
            </div>
            <div className="form-group">
              <label>Tuition / Remedial</label>
              <select name="tuition_remedial" value={formData.tuition_remedial} onChange={handleChange} className="form-control" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <option value="Tuition">Tuition</option>
                <option value="Remedial">Remedial</option>
              </select>
            </div>
          </div>

          <div className="section-title" style={{ marginTop: '2rem' }}>Academic Details</div>

          <div className="form-group">
            <label>Topic Covered <span style={{color: 'red'}}>*</span></label>
            <textarea name="topic_covered" value={formData.topic_covered} onChange={handleChange} rows="3" required />
          </div>

          <div className="form-group">
            <label>Home Work <span style={{color: 'red'}}>*</span></label>
            <textarea name="homework" value={formData.homework} onChange={handleChange} rows="2" placeholder="Enter assigned homework..." required />
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
              Performance Rating <span style={{color: 'red'}}>*</span>
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {[1, 2, 3, 4, 5].map((star) => {
                const activeStar = hoverRating || formData.rating || 5;
                const isFilled = star <= activeStar;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, rating: star }))}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '32px',
                      color: isFilled ? '#f59e0b' : '#d1d5db',
                      padding: '0 2px',
                      transition: 'color 0.15s ease, transform 0.15s ease',
                      transform: isFilled ? 'scale(1.1)' : 'scale(1.0)',
                      outline: 'none',
                      lineHeight: 1
                    }}
                    title={`${star} Star${star > 1 ? 's' : ''}`}
                  >
                    ★
                  </button>
                );
              })}
              <span style={{ marginLeft: '12px', fontSize: '15px', fontWeight: '700', color: '#1f2937' }}>
                {formData.rating || 5} / 5 Stars
              </span>
            </div>
          </div>

          <div className="form-group">
            <label>Remarks</label>
            <textarea name="remarks" value={formData.remarks} onChange={handleChange} rows="2" placeholder="Any additional notes about the student's performance..." />
          </div>

          <button type="submit" className="submit-btn" style={{ marginTop: '2rem' }}>
            {isEditing ? 'Save Changes' : 'Submit Class Log'}
          </button>

          {status && (
            <div className={`status-message ${status.includes('Error') || status.includes('error') ? 'error' : 'success'}`}>
              {status}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default ClassLogForm;

