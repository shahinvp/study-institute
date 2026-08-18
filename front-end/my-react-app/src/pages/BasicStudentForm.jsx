import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

function BasicStudentForm() {
  const [formData, setFormData] = useState({
    student_name: '',
    class_grade: '',
    subject: '',
    tuition_remedial: 'Tuition',
    place: 'Calicut',
    class_time: ''
  });

  const [status, setStatus] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      setIsEditing(true);
      fetchStudentData(id);
    }
  }, [id]);

  const fetchStudentData = async (studentId) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/basic-users/${studentId}/`);
      if (response.ok) {
        const data = await response.json();
        setFormData(data);
        if (data.class_time) {
          const parts = data.class_time.split(' - ');
          if (parts.length === 2) {
            setStartTime(parts[0]);
            setEndTime(parts[1]);
          } else if (parts.length === 1 && parts[0].includes('to')) {
            const toParts = parts[0].split(' to ');
            if(toParts.length === 2) {
               setStartTime(toParts[0].trim());
               setEndTime(toParts[1].trim());
            }
          }
        }
      } else {
        setStatus('Error: Could not load basic student data for editing.');
      }
    } catch (error) {
      setStatus('Network error while loading student data.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleTimeChange = (type, value) => {
    if (type === 'start') {
      setStartTime(value);
      setFormData(prev => ({ ...prev, class_time: `${value} - ${endTime}` }));
    } else {
      setEndTime(value);
      setFormData(prev => ({ ...prev, class_time: `${startTime} - ${value}` }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(isEditing ? 'Updating...' : 'Submitting...');
    try {
      const url = isEditing
        ? `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/basic-users/${id}/`
        : `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/basic-users/`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setStatus(isEditing ? 'Success! Student updated. Redirecting...' : 'Success! Student created. Redirecting...');
        setTimeout(() => {
          navigate('/view-basic-students');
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
      <div className="form-wrapper" style={{ maxWidth: '600px' }}>
        <button 
          type="button" 
          onClick={() => navigate('/view-basic-students')} 
          style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '0.95rem', fontWeight: '500', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', padding: 0 }}
        >
          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back
        </button>
        <div className="form-header">
          <h1>{isEditing ? 'Edit Basic Details' : 'Basic Student Details'}</h1>
          <p>{isEditing ? 'Update the details for this student.' : 'Fill out the form below to record basic student details.'}</p>
        </div>

        <form onSubmit={handleSubmit} className="student-form">
          <div className="form-group">
            <label>Student Name <span style={{color: 'red'}}>*</span></label>
            <input type="text" name="student_name" value={formData.student_name} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Class <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="class_grade" value={formData.class_grade} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Subject <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="subject" value={formData.subject} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Tuition / Remedial</label>
              <select name="tuition_remedial" value={formData.tuition_remedial} onChange={handleChange} className="form-control" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                <option value="Tuition">Tuition</option>
                <option value="Remedial">Remedial</option>
              </select>
            </div>
            <div className="form-group">
              <label>Place / Center <span style={{color: 'red'}}>*</span></label>
              <select name="place" value={formData.place || 'Calicut'} onChange={handleChange} className="form-control" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb' }} required>
                <option value="Calicut">Calicut</option>
                <option value="Narikkuni">Narikkuni</option>
                <option value="Palolithazham">Palolithazham</option>
                <option value="Ellettil vattoli">Ellettil vattoli</option>
              </select>
            </div>
          </div>

          <div className="form-group" style={{ display: 'flex', gap: '10px', marginBottom: '1.5rem' }}>
            <div style={{ flex: 1 }}>
              <label>Start Time <span style={{color: 'red'}}>*</span></label>
              <input type="time" value={startTime} onChange={(e) => handleTimeChange('start', e.target.value)} required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', boxSizing: 'border-box' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label>End Time <span style={{color: 'red'}}>*</span></label>
              <input type="time" value={endTime} onChange={(e) => handleTimeChange('end', e.target.value)} required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', boxSizing: 'border-box' }} />
            </div>
          </div>

          <button type="submit" className="submit-btn" style={{ marginTop: '2rem' }}>
            {isEditing ? 'Save Changes' : 'Submit Details'}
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

export default BasicStudentForm;

