import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/green_logo.png';

function StaffRegister() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    full_name: '',
    username: '',
    password: '',
    profile_photo: '',
    role: 'Mentor',
    place: 'Calicut',
    phone_number_1: '',
    phone_number_2: '',
    email: '',
    date_of_birth: '',
    address: '',
    joining_date: new Date().toISOString().split('T')[0],
    subjects_classes_handling: '',
    emergency_contact_person: 'Mother',
    emergency_phone_number: '',
    status: 'Pending'
  });

  const [photoPreview, setPhotoPreview] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
        setFormData(prev => ({ ...prev, profile_photo: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.profile_photo) {
      setStatusMsg('Error: Profile Photo is required.');
      return;
    }
    
    setStatusMsg('Checking credentials...');
    setLoading(true);

    try {
      // 1. Pre-fetch existing staff users to check for duplicate username or email
      const checkRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/`);
      if (checkRes.ok) {
        const existingUsers = await checkRes.json();
        
        const usernameTaken = existingUsers.some(
          u => u.username?.toLowerCase() === formData.username.trim().toLowerCase()
        );
        if (usernameTaken) {
          setStatusMsg(`Error: Username '${formData.username.trim()}' is already taken. Please choose another username.`);
          setLoading(false);
          return;
        }

        const emailTaken = existingUsers.some(
          u => u.email?.toLowerCase() === formData.email.trim().toLowerCase()
        );
        if (emailTaken) {
          setStatusMsg(`Error: Email address '${formData.email.trim()}' is already registered. Please use another email.`);
          setLoading(false);
          return;
        }
      }

      setStatusMsg('Submitting registration request...');

      // 2. Submit new staff user
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setStatusMsg('Success! Your registration has been submitted. Please wait for Manager approval before logging in.');
        setTimeout(() => {
          navigate('/staff-login');
        }, 2500);
      } else {
        const errData = await response.json();
        if (errData.username) {
          const msg = Array.isArray(errData.username) ? errData.username[0] : errData.username;
          setStatusMsg(`Error: ${msg}`);
        } else if (errData.email) {
          const msg = Array.isArray(errData.email) ? errData.email[0] : errData.email;
          setStatusMsg(`Error: ${msg}`);
        } else {
          setStatusMsg(`Error: ${JSON.stringify(errData)}`);
        }
      }
    } catch (error) {
      console.error(error);
      setStatusMsg('Network error. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ minHeight: '100vh', backgroundColor: '#f8fafc', padding: '40px 20px', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: '800px', background: 'white', borderRadius: '24px', padding: '40px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.01)', border: '1px solid #e2e8f0' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <img src={logo} alt="Hide & Seek Logo" style={{ height: '70px', objectFit: 'contain', marginBottom: '10px' }} />
          <h1 style={{ margin: '0 0 8px 0', fontSize: '26px', color: '#0f172a', fontWeight: '800' }}>Staff Account Registration</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>Fill out your complete profile details below to request access.</p>
        </div>

        <form onSubmit={handleSubmit}>
          
          {/* Section 1: Basic & Login Credentials */}
          <h3 style={{ fontSize: '15px', color: '#0ba355', borderBottom: '2px solid #f1f5f9', paddingBottom: '8px', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>1. Basic & Account Credentials</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Full Name <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="full_name" value={formData.full_name} onChange={handleChange} required placeholder="Enter full name..." style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Username <span style={{color: 'red'}}>*</span></label>
              <input type="text" name="username" value={formData.username} onChange={handleChange} required placeholder="Choose a username..." style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Email Address <span style={{color: 'red'}}>*</span></label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="e.g. staff@hidenseek.com" style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Password <span style={{color: 'red'}}>*</span></label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} required placeholder="Enter account password..." style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
          </div>

          {/* Profile Photo */}
          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Profile Photo <span style={{color: 'red'}}>*</span></label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} required style={{ fontSize: '13px', color: '#475569' }} />
              {photoPreview && (
                <img src={photoPreview} alt="Preview" style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #0ba355' }} />
              )}
            </div>
          </div>

          {/* Section 2: Center Location */}
          <h3 style={{ fontSize: '15px', color: '#0ba355', borderBottom: '2px solid #f1f5f9', paddingBottom: '8px', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>2. Assigned Center Location</h3>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Offline Center / Online <span style={{color: 'red'}}>*</span></label>
            <select name="place" value={formData.place} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', backgroundColor: 'white' }}>
              <option value="Online">Online</option>
              <option value="Calicut">Calicut</option>
              <option value="Narikkuni">Narikkuni</option>
              <option value="Palolithazham">Palolithazham</option>
              <option value="Ellettil Vattoly">Ellettil Vattoly</option>
            </select>
          </div>

          {/* Section 3: Contact & Personal Details */}
          <h3 style={{ fontSize: '15px', color: '#0ba355', borderBottom: '2px solid #f1f5f9', paddingBottom: '8px', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>3. Contact & Personal Details</h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Phone Number 1 <span style={{color: 'red'}}>*</span></label>
              <input type="tel" name="phone_number_1" value={formData.phone_number_1} onChange={handleChange} required placeholder="Primary phone number..." style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Phone Number 2 <span style={{color: 'red'}}>*</span></label>
              <input type="tel" name="phone_number_2" value={formData.phone_number_2} onChange={handleChange} required placeholder="Secondary phone number..." style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Date of Birth <span style={{color: 'red'}}>*</span></label>
              <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Joining Date <span style={{color: 'red'}}>*</span></label>
              <input type="date" name="joining_date" value={formData.joining_date} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Full Address <span style={{color: 'red'}}>*</span></label>
            <textarea name="address" value={formData.address} onChange={handleChange} rows="2" required placeholder="Enter residential address..." style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Subjects & Classes Handling <span style={{color: 'red'}}>*</span></label>
            <textarea name="subjects_classes_handling" value={formData.subjects_classes_handling} onChange={handleChange} required rows="2" placeholder="e.g. English, Math - Grade 1 to 5" style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
          </div>

          {/* Section 4: Emergency Contact */}
          <h3 style={{ fontSize: '15px', color: '#0ba355', borderBottom: '2px solid #f1f5f9', paddingBottom: '8px', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>4. Emergency Contact</h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '30px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Contact Person Relation</label>
              <select name="emergency_contact_person" value={formData.emergency_contact_person} onChange={handleChange} style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', backgroundColor: 'white' }}>
                <option value="Mother">Mother</option>
                <option value="Father">Father</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Emergency Phone Number <span style={{color: 'red'}}>*</span></label>
              <input type="tel" name="emergency_phone_number" value={formData.emergency_phone_number} onChange={handleChange} required placeholder="Emergency contact phone..." style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
          </div>

          <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', backgroundColor: '#0ba355', color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(11, 163, 85, 0.3)' }}>
            {loading ? 'Submitting Registration...' : 'Submit Registration Request'}
          </button>

          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <span style={{ fontSize: '13px', color: '#64748b' }}>Already registered? </span>
            <button type="button" onClick={() => navigate('/staff-login')} style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: '700', cursor: 'pointer', fontSize: '13px' }}>
              Back to Login
            </button>
          </div>

          {statusMsg && (
            <div style={{ marginTop: '20px', padding: '14px', borderRadius: '10px', textAlign: 'center', fontSize: '14px', fontWeight: '600', backgroundColor: statusMsg.includes('Error') ? '#fee2e2' : '#dcfce7', color: statusMsg.includes('Error') ? '#991b1b' : '#166534' }}>
              {statusMsg}
            </div>
          )}
        </form>

      </div>
    </div>
  );
}

export default StaffRegister;

