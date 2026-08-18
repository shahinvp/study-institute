import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import '../App.css'; 

function PaymentForm() {
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState({
    student_name: '',
    course_program: 'Remedial',
    center: 'Online',
    payment_frequency: 'Monthly',
    assessment_fee: 0,
    course_fee: 0,
    discount: 0,
    payment_status: 'Pending',
    next_due_date: '',
    fee_concession_details: '',
    special_instructions: '',
    parent_request: '',
    internal_office_notes: '',
    amount_paid: '',
    payment_date: '',
    payment_method: 'Cash',
    receipt_number: '',
    staff_name: ''
  });

  const [status, setStatus] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      setIsEditing(true);
      fetchPaymentData(id);
    }
  }, [id]);

  const fetchPaymentData = async (paymentId) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/${paymentId}/`);
      if (response.ok) {
        const data = await response.json();
        setFormData(data);
      } else {
        setStatus('Error: Could not load payment data for editing.');
      }
    } catch (error) {
      setStatus('Network error while loading payment data.');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.student_name) {
      setStatus('Error: Please enter a student name.');
      return;
    }

    if (!formData.amount_paid || parseFloat(formData.amount_paid) <= 0) {
      setStatus('Error: Amount Paid is required.');
      return;
    }
    if (!formData.payment_date) {
      setStatus('Error: Payment Date is required.');
      return;
    }
    if (!formData.receipt_number || !formData.receipt_number.trim()) {
      setStatus('Error: Transaction / Receipt Number is required.');
      return;
    }
    if (!formData.staff_name || !formData.staff_name.trim()) {
      setStatus('Error: Received By (Staff Name) is required.');
      return;
    }

    setStatus(isEditing ? 'Updating...' : 'Submitting...');
    try {
      const url = isEditing
        ? `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/${id}/`
        : `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setStatus(isEditing ? 'Success! Payment details updated. Redirecting...' : 'Success! Payment details created. Redirecting...');
        setTimeout(() => {
          navigate('/payments');
        }, 1500);
      } else {
        const errorData = await response.json();
        if (errorData.student) {
          const errMsg = Array.isArray(errorData.student) ? errorData.student.join(" ") : errorData.student;
          if (errMsg.toLowerCase().includes("already exists")) {
            setStatus("Error: A payment profile already exists for this student. Please edit the existing profile from the Payments dashboard.");
          } else if (errMsg.toLowerCase().includes("null") || errMsg.toLowerCase().includes("required")) {
            setStatus("Error: Please select a valid student from the dropdown list.");
          } else {
            setStatus(`Error: ${errMsg}`);
          }
        } else {
          setStatus(`Error: ${JSON.stringify(errorData)}`);
        }
      }
    } catch (error) {
      console.error(error);
      setStatus('Error: Network error. Please make sure the server is running.');
    }
  };

  const totalFee = parseFloat(formData.course_fee || 0) - parseFloat(formData.discount || 0);

  return (
    <div className="payment-form-page">
      <style>{`
        .payment-form-page {
          padding: 40px;
          min-height: 100vh;
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          font-family: 'Inter', 'Segoe UI', Roboto, sans-serif;
        }
        .payment-form-card {
          max-width: 800px;
          margin: 0 auto;
          background: white;
          padding: 40px;
          border-radius: 24px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.03);
        }
        .form-grid-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 25px;
        }
        .form-grid-3 {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 15px;
          margin-bottom: 25px;
        }
        .form-grid-4 {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr 1fr;
          gap: 15px;
          margin-bottom: 25px;
        }
        .total-fee-banner {
          background: #f8fafc;
          padding: 15px 20px;
          border-radius: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
        }
        
        @media (max-width: 768px) {
          .payment-form-page {
            padding: 15px;
          }
          .payment-form-card {
            padding: 20px;
            border-radius: 16px;
          }
          .form-grid-2, .form-grid-3, .form-grid-4 {
            grid-template-columns: 1fr;
            gap: 15px;
          }
          .total-fee-banner {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .total-fee-banner > span:last-child {
            font-size: 20px !important;
          }
          .next-due-date-wrapper input {
            width: 100% !important;
          }
        }
      `}</style>
      <div className="payment-form-card">
        <button 
          type="button" 
          onClick={() => navigate('/payments')} 
          style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '14px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '30px', padding: 0 }}
        >
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          Back to Payments
        </button>
        
        <div style={{ marginBottom: '30px', borderBottom: '1px solid #f1f5f9', paddingBottom: '20px' }}>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '28px', color: '#0f172a', fontWeight: '800', letterSpacing: '-0.5px' }}>
            {isEditing ? 'Edit Payment Details' : 'Create Payment Profile'}
          </h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>
            {isEditing ? 'Update the financial structure for this student.' : 'Setup the fee structure and payment rules for a student.'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          
          <h3 style={{ fontSize: '16px', color: '#0f172a', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px', marginBottom: '20px' }}>1. Admission Information</h3>
          <div className="form-grid-2">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Student Name <span style={{color: 'red'}}>*</span></label>
              <input 
                type="text" 
                name="student_name"
                value={formData.student_name} 
                onChange={handleChange} 
                placeholder="Enter student name..."
                required 
                style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }} 
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Course / Program <span style={{color: 'red'}}>*</span></label>
              <select 
                name="course_program" 
                value={formData.course_program || 'Remedial'} 
                onChange={handleChange} 
                required 
                style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }}
              >
                <option value="Remedial">Remedial</option>
                <option value="Tuition">Tuition</option>
                <option value="Handwriting">Handwriting</option>
              </select>
            </div>
          </div>

          <h3 style={{ fontSize: '16px', color: '#0f172a', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px', marginBottom: '20px' }}>2. Learning Mode</h3>
          <div className="form-grid-2">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Learning Center / Mode <span style={{color: 'red'}}>*</span></label>
              <select name="center" value={formData.center} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}>
                <option value="Online">Online</option>
                <option value="Karaparamba">Offline - Karaparamba</option>
                <option value="Narikkuni">Offline - Narikkuni</option>
                <option value="Elettil Vattoly">Offline - Elettil Vattoly</option>
                <option value="Palolithazham">Offline - Palolithazham</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Payment Status <span style={{color: 'red'}}>*</span></label>
              <select name="payment_status" value={formData.payment_status} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}>
                <option value="Pending">Pending</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
          </div>

          <h3 style={{ fontSize: '16px', color: '#0f172a', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px', marginBottom: '20px' }}>3. Fee Structure & Frequency</h3>
          
          <div className="form-grid-4">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Assessment Fee (₹) <span style={{color: 'red'}}>*</span></label>
              <input type="number" step="0.01" name="assessment_fee" value={formData.assessment_fee} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Course Fee (₹) <span style={{color: 'red'}}>*</span></label>
              <input type="number" step="0.01" name="course_fee" value={formData.course_fee} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Discount (₹) <span style={{color: 'red'}}>*</span></label>
              <input type="number" step="0.01" name="discount" value={formData.discount} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Payment Frequency <span style={{color: 'red'}}>*</span></label>
              <select name="payment_frequency" value={formData.payment_frequency || 'Monthly'} onChange={handleChange} required style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Term-wise">Term-wise</option>
                <option value="One-time">One-time / Full</option>
                <option value="Custom">Custom / Installments</option>
              </select>
            </div>
          </div>
          
          <div className="total-fee-banner">
            <div>
              <span style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', display: 'block' }}>Calculated Total Fee</span>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>(Course Fee - Discount; Assessment Fee tracked separately)</span>
            </div>
            <span style={{ fontSize: '24px', fontWeight: '800', color: '#0ba355' }}>₹{totalFee > 0 ? totalFee.toFixed(2) : '0.00'}</span>
          </div>

          <div className="next-due-date-wrapper" style={{ marginBottom: '30px' }}>
             <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Next Due Date <span style={{color: 'red'}}>*</span></label>
             <input type="date" name="next_due_date" value={formData.next_due_date || ''} onChange={handleChange} required style={{ width: '50%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
          </div>

          <h3 style={{ fontSize: '16px', color: '#0f172a', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px', marginBottom: '20px' }}>4. Record Payment</h3>
          
          <div className="form-grid-3">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                Amount Paid (₹) <span style={{color: 'red'}}>*</span>
              </label>
              <input type="number" step="0.01" name="amount_paid" value={formData.amount_paid || ''} onChange={handleChange} placeholder="e.g. 10000" required style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                Payment Date <span style={{color: 'red'}}>*</span>
              </label>
              <input 
                type="date" 
                name="payment_date" 
                value={formData.payment_date || ''} 
                onChange={handleChange} 
                required
                style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                Payment Method <span style={{color: 'red'}}>*</span>
              </label>
              <select 
                name="payment_method" 
                value={formData.payment_method || 'Cash'} 
                onChange={handleChange} 
                required
                style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>
          
          <div className="form-grid-2">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                Transaction / Receipt Number <span style={{color: 'red'}}>*</span>
              </label>
              <input 
                type="text" 
                name="receipt_number" 
                value={formData.receipt_number || ''} 
                onChange={handleChange} 
                placeholder="e.g. REC-001" 
                required
                style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>
                Received By (Staff Name) <span style={{color: 'red'}}>*</span>
              </label>
              <input 
                type="text" 
                name="staff_name" 
                value={formData.staff_name || ''} 
                onChange={handleChange} 
                placeholder="e.g. John Doe" 
                required
                style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }} 
              />
            </div>
          </div>

          <h3 style={{ fontSize: '16px', color: '#0f172a', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px', marginBottom: '20px' }}>6. Additional Notes</h3>

          <div className="form-grid-2">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Fee Concession Details</label>
              <textarea name="fee_concession_details" value={formData.fee_concession_details} onChange={handleChange} rows="3" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical' }}></textarea>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Special Instructions</label>
              <textarea name="special_instructions" value={formData.special_instructions} onChange={handleChange} rows="3" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical' }}></textarea>
            </div>
          </div>
          <div className="form-grid-2">
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Parent Request</label>
              <textarea name="parent_request" value={formData.parent_request} onChange={handleChange} rows="3" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical' }}></textarea>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Internal Office Notes</label>
              <textarea name="internal_office_notes" value={formData.internal_office_notes} onChange={handleChange} rows="3" style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical' }}></textarea>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '15px', marginTop: '40px' }}>
            <button type="submit" style={{ flex: 1, padding: '16px', background: 'linear-gradient(135deg, #0ba355 0%, #059669 100%)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '16px', cursor: 'pointer', boxShadow: '0 10px 20px -5px rgba(11, 163, 85, 0.4)' }}>
              {isEditing ? 'Save Changes' : 'Create Payment Profile'}
            </button>
          </div>

          {status && (
            <div style={{ marginTop: '20px', padding: '15px', borderRadius: '12px', fontSize: '14px', fontWeight: '600', backgroundColor: status.includes('Error') ? '#fee2e2' : '#dcfce7', color: status.includes('Error') ? '#991b1b' : '#166534' }}>
              {status}
            </div>
          )}

        </form>
      </div>
    </div>
  );
}

export default PaymentForm;

