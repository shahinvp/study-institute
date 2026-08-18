import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../App.css'; 

function StudentPayments() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [filters, setFilters] = useState({
    learning_mode: '',
    center: '',
    status: '',
    due_status: '',
    batch: '',
    frequency: '',
  });

  // Details Modal State
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Quick Payment Modal State
  const [quickPayPayment, setQuickPayPayment] = useState(null);
  const [isQuickPayOpen, setIsQuickPayOpen] = useState(false);
  const [quickPayForm, setQuickPayForm] = useState({
    amount: '',
    date: new Date().toISOString().split('T')[0],
    payment_method: 'Cash',
    receipt_number: '',
    staff_name: '',
    remarks: ''
  });
  const [quickPayStatus, setQuickPayStatus] = useState('');

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => {
      fetchData(true);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const paymentsRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/`);
      let paymentsData = [];
      if (paymentsRes.ok) paymentsData = await paymentsRes.json();
      setPayments(Array.isArray(paymentsData) ? paymentsData : []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  const openDetails = (payment) => {
    setSelectedPayment(payment);
    setIsModalOpen(true);
  };

  const closeDetails = () => {
    setIsModalOpen(false);
    setTimeout(() => setSelectedPayment(null), 300); // Wait for transition
  };

  const openQuickPay = (payment) => {
    setQuickPayPayment(payment);
    setQuickPayForm({
      amount: '',
      date: new Date().toISOString().split('T')[0],
      payment_method: 'Cash',
      receipt_number: '',
      staff_name: '',
      remarks: ''
    });
    setQuickPayStatus('');
    setIsQuickPayOpen(true);
  };

  const closeQuickPay = () => {
    setIsQuickPayOpen(false);
    setTimeout(() => setQuickPayPayment(null), 300);
  };

  const handleQuickPaySubmit = async (e) => {
    e.preventDefault();
    if (!quickPayForm.amount || parseFloat(quickPayForm.amount) <= 0) {
      setQuickPayStatus('Error: Please enter a valid payment amount.');
      return;
    }
    if (!quickPayForm.receipt_number || !quickPayForm.receipt_number.trim()) {
      setQuickPayStatus('Error: Receipt / Reference Number is required.');
      return;
    }
    if (!quickPayForm.staff_name || !quickPayForm.staff_name.trim()) {
      setQuickPayStatus('Error: Staff Name (Received By) is required.');
      return;
    }
    if (!quickPayPayment) return;

    setQuickPayStatus('Recording payment...');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payment-history/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment: quickPayPayment.id,
          amount: parseFloat(quickPayForm.amount),
          date: quickPayForm.date,
          payment_method: quickPayForm.payment_method,
          receipt_number: quickPayForm.receipt_number,
          staff_name: quickPayForm.staff_name,
          remarks: quickPayForm.remarks
        })
      });

      if (response.ok) {
        setQuickPayStatus('Success! Payment recorded. Balance updated.');
        await fetchData();

        // If details modal is open for this student, update it
        if (selectedPayment && selectedPayment.id === quickPayPayment.id) {
          const updatedRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/${quickPayPayment.id}/`);
          if (updatedRes.ok) {
            const updatedData = await updatedRes.json();
            setSelectedPayment(updatedData);
          }
        }

        setTimeout(() => {
          setIsQuickPayOpen(false);
          setQuickPayStatus('');
        }, 1200);
      } else {
        const errData = await response.json();
        setQuickPayStatus(`Error: ${JSON.stringify(errData)}`);
      }
    } catch (error) {
      console.error(error);
      setQuickPayStatus('Error: Network connection failed.');
    }
  };

  const handleDeletePayment = async (paymentId, studentName) => {
    if (window.confirm(`Are you sure you want to delete the payment profile for "${studentName}"? This will permanently delete the profile and all associated payment history.`)) {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/${paymentId}/`, {
          method: 'DELETE'
        });
        if (response.ok) {
          await fetchData();
          if (selectedPayment && selectedPayment.id === paymentId) {
            closeDetails();
          }
        } else {
          alert('Error: Could not delete payment profile.');
        }
      } catch (error) {
        console.error('Delete error:', error);
        alert('Network error while deleting payment profile.');
      }
    }
  };

  const handleDeleteHistoryItem = async (historyId) => {
    if (window.confirm('Are you sure you want to delete this installment transaction?')) {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payment-history/${historyId}/`, {
          method: 'DELETE'
        });
        if (response.ok) {
          await fetchData();
          if (selectedPayment) {
            const updatedRes = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/payments/${selectedPayment.id}/`);
            if (updatedRes.ok) {
              const updatedData = await updatedRes.json();
              setSelectedPayment(updatedData);
            }
          }
        } else {
          alert('Error: Could not delete transaction entry.');
        }
      } catch (error) {
        console.error('Delete history error:', error);
      }
    }
  };

  const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

  const filteredPayments = payments.filter(p => {
    if (currentUser?.role === 'Head' && currentUser?.place) {
      if (p.center && p.center.toLowerCase() !== currentUser.place.toLowerCase()) {
        return false;
      }
    }
    if (filters.learning_mode) {
       const isOnline = p.center === 'Online';
       if (filters.learning_mode === 'Online' && !isOnline) return false;
       if (filters.learning_mode === 'Offline' && isOnline) return false;
    }
    if (filters.center && p.center !== filters.center) return false;
    if (filters.status && p.payment_status !== filters.status) return false;
    if (filters.frequency && (p.payment_frequency || 'Monthly') !== filters.frequency) return false;
    if (filters.batch && p.course_program !== filters.batch) return false;
    
    if (filters.due_status) {
       if (p.payment_status === 'Paid') return false;
       if (!p.next_due_date) return false;
       
       const today = new Date();
       today.setHours(0,0,0,0);
       const due = new Date(p.next_due_date);
       due.setHours(0,0,0,0);
       
       const diffTime = due - today;
       const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

       if (filters.due_status === 'Overdue' && diffDays >= 0) return false;
       if (filters.due_status === 'Due This Week' && (diffDays < 0 || diffDays > 7)) return false;
       if (filters.due_status === 'Due This Month' && (due.getMonth() !== today.getMonth() || due.getFullYear() !== today.getFullYear())) return false;
    }
    return true;
  });

  const uniqueBatches = [...new Set(payments.map(p => p.course_program).filter(Boolean))];

  // Dashboard calculations
  const totalFee = filteredPayments.reduce((acc, p) => acc + parseFloat(p.total_fee || 0), 0);
  const totalPaid = filteredPayments.reduce((acc, p) => acc + parseFloat(p.total_paid || 0), 0);
  const outstanding = totalFee - totalPaid;

  return (
    <div style={{
      padding: '40px',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      fontFamily: "'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    }}>
      <style>{`
        .payment-card {
          background: rgba(255, 255, 255, 0.7);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 1);
          border-radius: 24px;
          padding: 30px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.03), inset 0 2px 4px rgba(255,255,255,0.5);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .payment-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 30px 50px rgba(0,0,0,0.06), inset 0 2px 4px rgba(255,255,255,0.8);
        }
        .filter-select {
          appearance: none;
          background: white url('data:image/svg+xml;utf8,<svg width="24" height="24" fill="none" stroke="%23475569" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path></svg>') no-repeat right 10px center;
          background-size: 14px;
          padding: 8px 30px 8px 12px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          font-size: 13px;
          color: #1e293b;
          font-weight: 500;
          box-shadow: 0 1px 3px rgba(0,0,0,0.02);
          transition: all 0.2s ease;
          outline: none;
          cursor: pointer;
        }
        .filter-select:focus, .filter-select:hover {
          border-color: #0ba355;
          box-shadow: 0 0 0 3px rgba(11, 163, 85, 0.1);
        }
        .filter-wrapper {
          background: rgba(255, 255, 255, 0.7);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 24px;
          border: 1px solid rgba(255, 255, 255, 1);
          box-shadow: 0 4px 15px rgba(0,0,0,0.02);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .filter-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 12px;
        }
        @media (max-width: 600px) {
          .filter-wrapper {
            padding: 15px;
          }
          .filter-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
          }
          .filter-select {
            padding: 6px 24px 6px 8px;
            font-size: 11px;
            background-size: 12px;
            background-position: right 6px center;
          }
        }
        .details-modal-header {
          background: linear-gradient(135deg, #0ba355 0%, #059669 100%);
          padding: 30px;
          color: white;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .details-title-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        .details-actions-row {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        .details-body-grid {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 25px;
        }
        .details-inner-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }
        @media (max-width: 900px) {
          .details-body-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 600px) {
          .details-modal-header {
            padding: 20px;
            gap: 15px;
          }
          .details-actions-row button {
            flex: 1 1 calc(50% - 6px);
            justify-content: center;
            font-size: 12px !important;
            padding: 8px 10px !important;
          }
          .details-inner-grid {
            grid-template-columns: 1fr;
          }
        }
        .data-table-row {
          transition: all 0.2s ease;
          border-bottom: 1px solid #f1f5f9;
        }
        .data-table-row:hover {
          background-color: #f8fafc;
          transform: scale(1.001);
        }
        .action-btn {
          padding: 8px 16px;
          background: linear-gradient(135deg, #0ba355 0%, #059669 100%);
          color: white;
          border: none;
          border-radius: 50px;
          font-weight: 600;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 10px rgba(11, 163, 85, 0.3);
        }
        .action-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(11, 163, 85, 0.4);
        }
        .action-btn-pay {
          padding: 8px 16px;
          background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
          color: white;
          border: none;
          border-radius: 50px;
          font-weight: 600;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 10px rgba(37, 99, 235, 0.3);
          margin-right: 8px;
        }
        .action-btn-pay:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(37, 99, 235, 0.4);
        }
        .action-btn-delete {
          padding: 8px 16px;
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
          color: white;
          border: none;
          border-radius: 50px;
          font-weight: 600;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 4px 10px rgba(239, 68, 68, 0.3);
          margin-left: 8px;
        }
        .action-btn-delete:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(239, 68, 68, 0.4);
        }
        .modal-enter {
          opacity: 0;
          transform: scale(0.95);
          animation: modalFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes modalFadeIn {
          to { opacity: 1; transform: scale(1); }
        }
        .badge-paid {
          background: #dcfce7; color: #166534; border: 1px solid #bbf7d0;
        }
        .badge-pending {
          background: #fee2e2; color: #991b1b; border: 1px solid #fecaca;
        }
        .badge-partial {
          background: #fef3c7; color: #92400e; border: 1px solid #fde68a;
        }
        .badge-freq {
          background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 4px 10px; borderRadius: 20px; font-size: 11px; font-weight: 600;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 25px;
          margin-bottom: 40px;
        }
        .stat-icon {
          width: 60px;
          height: 60px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .stat-title {
          font-size: 13px;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 1px;
          font-weight: 600;
        }
        .stat-value {
          font-size: 32px;
          font-weight: 800;
          margin-top: 4px;
          letter-spacing: -1px;
        }
        @media (max-width: 600px) {
          .stats-grid {
            gap: 15px;
            margin-bottom: 25px;
          }
          .payment-card {
            padding: 16px !important;
          }
          .stat-icon {
            width: 48px;
            height: 48px;
            border-radius: 12px;
          }
          .stat-icon svg {
            width: 22px;
            height: 22px;
          }
          .stat-title {
            font-size: 11px;
          }
          .stat-value {
            font-size: 24px;
            margin-top: 2px;
          }
        }

      `}</style>

      {/* Header */}
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>Student Financials</h1>
          <p style={{ margin: 0, color: '#64748b', fontSize: '15px' }}>Manage fee structures, payment frequencies, track installment payments, and view live balances.</p>
        </div>
      </div>

      {/* Advanced Filters */}
      <div className="filter-wrapper">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0f172a', fontWeight: '700', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
          Filter Payments
        </div>
        <div className="filter-grid">
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Learning Mode</label>
            <select value={filters.learning_mode} onChange={(e) => setFilters({...filters, learning_mode: e.target.value})} className="filter-select" style={{ width: '100%', borderRadius: '12px' }}>
              <option value="">All Modes</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Center</label>
            <select value={filters.center} onChange={(e) => setFilters({...filters, center: e.target.value})} className="filter-select" style={{ width: '100%', borderRadius: '12px' }}>
              <option value="">All Centres</option>
              <option value="Karaparamba">Karaparamba</option>
              <option value="Narikkuni">Narikkuni</option>
              <option value="Elettil Vattoly">Elettil Vattoly</option>
              <option value="Palolithazham">Palolithazham</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Frequency</label>
            <select value={filters.frequency} onChange={(e) => setFilters({...filters, frequency: e.target.value})} className="filter-select" style={{ width: '100%', borderRadius: '12px' }}>
              <option value="">All Frequencies</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Term-wise">Term-wise</option>
              <option value="One-time">One-time</option>
              <option value="Custom">Custom / Installments</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Payment Status</label>
            <select value={filters.status} onChange={(e) => setFilters({...filters, status: e.target.value})} className="filter-select" style={{ width: '100%', borderRadius: '12px' }}>
              <option value="">All Statuses</option>
              <option value="Paid">Fully Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Due Date Status</label>
            <select value={filters.due_status} onChange={(e) => setFilters({...filters, due_status: e.target.value})} className="filter-select" style={{ width: '100%', borderRadius: '12px' }}>
              <option value="">Any Due Date</option>
              <option value="Overdue">Overdue Payments</option>
              <option value="Due This Week">Due This Week</option>
              <option value="Due This Month">Due This Month</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>Batch / Program</label>
            <select value={filters.batch} onChange={(e) => setFilters({...filters, batch: e.target.value})} className="filter-select" style={{ width: '100%', borderRadius: '12px' }}>
              <option value="">All Batches</option>
              <option value="Remedial">Remedial</option>
              <option value="Tuition">Tuition</option>
              <option value="Handwriting">Handwriting</option>
              {uniqueBatches.filter(b => !['Remedial', 'Tuition', 'Handwriting'].includes(b)).map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Stats Dashboard */}
      <div className="stats-grid">
        
        {/* Total Fee Card */}
        <div className="payment-card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', color: '#2563eb' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12M6 8h12M6 13h7M6 13a5 5 0 0 0 5-5M6 13l9 8"/></svg>
          </div>
          <div>
            <div className="stat-title">Total Expected Fee</div>
            <div className="stat-value" style={{ color: '#1e293b' }}>₹{totalFee.toFixed(2)}</div>
          </div>
        </div>

        {/* Total Paid Card */}
        <div className="payment-card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', color: '#16a34a' }}>
            <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          <div>
            <div className="stat-title">Total Collected</div>
            <div className="stat-value" style={{ color: '#0ba355' }}>₹{totalPaid.toFixed(2)}</div>
          </div>
        </div>

        {/* Outstanding Card */}
        <div className="payment-card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)', color: '#dc2626' }}>
            <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          </div>
          <div>
            <div className="stat-title">Outstanding Balance</div>
            <div className="stat-value" style={{ color: '#ef4444' }}>₹{outstanding.toFixed(2)}</div>
          </div>
        </div>

      </div>

      {/* Main Table */}
      <div style={{ background: 'white', borderRadius: '24px', boxShadow: '0 10px 30px rgba(0,0,0,0.04)', overflow: 'hidden', border: '1px solid #f1f5f9' }}>
        
        <div style={{ padding: '20px 25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
          <h2 style={{ margin: 0, fontSize: '16px', color: '#1e293b', fontWeight: '700' }}>Payment Profiles & Installment Tracking</h2>
          <button 
            onClick={() => navigate('/add-payment')}
            style={{ 
              padding: '10px 20px', 
              background: 'linear-gradient(135deg, #0ba355 0%, #059669 100%)', 
              color: 'white', 
              border: 'none', 
              borderRadius: '50px', 
              fontWeight: '700', 
              fontSize: '13px', 
              cursor: 'pointer', 
              boxShadow: '0 8px 15px -5px rgba(11, 163, 85, 0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"></path></svg>
            Create Payment Profile
          </button>
        </div>

        <div className="table-responsive">
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
            <thead style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #f1f5f9' }}>
              <tr>
              <th style={{ padding: '20px 25px', textAlign: 'left', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Student Profile</th>
              <th style={{ padding: '20px 25px', textAlign: 'left', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Center & Program</th>
              <th style={{ padding: '20px 25px', textAlign: 'left', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Frequency</th>
              <th style={{ padding: '20px 25px', textAlign: 'left', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Total Fee & Balance</th>
              <th style={{ padding: '20px 25px', textAlign: 'left', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Status</th>
              <th style={{ padding: '20px 25px', textAlign: 'right', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Loading financial data...</td></tr>
            ) : filteredPayments.length === 0 ? (
              <tr><td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>No payment records match your filters.</td></tr>
            ) : (
              filteredPayments.map(payment => {
                const badgeClass = payment.payment_status === 'Paid' ? 'badge-paid' : payment.payment_status === 'Pending' ? 'badge-pending' : 'badge-partial';
                return (
                  <tr key={payment.id} className="data-table-row">
                    <td style={{ padding: '20px 25px' }}>
                      <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '15px', marginBottom: '4px' }}>{payment.student_name || 'Unknown'}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>Profile ID: #{payment.id}</div>
                    </td>
                    <td style={{ padding: '20px 25px' }}>
                      <div style={{ fontWeight: '600', color: '#334155', fontSize: '14px' }}>{payment.center}</div>
                      <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>{payment.course_program || 'General'}</div>
                    </td>
                    <td style={{ padding: '20px 25px' }}>
                      <span className="badge-freq">
                        {payment.payment_frequency || 'Monthly'}
                      </span>
                    </td>
                    <td style={{ padding: '20px 25px' }}>
                      <div style={{ fontSize: '14px', color: '#1e293b', fontWeight: '700' }}>₹{payment.total_fee} <span style={{fontSize: '11px', color: '#64748b', fontWeight: 'normal'}}>(Total)</span></div>
                      <div style={{ fontSize: '12px', color: '#0ba355', fontWeight: '600', marginTop: '2px' }}>Paid: ₹{payment.total_paid}</div>
                      <div style={{ fontSize: '12px', color: payment.outstanding_balance > 0 ? '#ef4444' : '#10b981', fontWeight: '700', marginTop: '2px' }}>
                        Remaining: ₹{payment.outstanding_balance}
                      </div>
                    </td>
                    <td style={{ padding: '20px 25px' }}>
                      <span className={badgeClass} style={{ padding: '6px 14px', borderRadius: '50px', fontSize: '12px', fontWeight: '700', letterSpacing: '0.5px' }}>
                        {payment.payment_status}
                      </span>
                    </td>
                    <td style={{ padding: '20px 25px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button onClick={() => openQuickPay(payment)} className="action-btn-pay">
                        + Pay Fee
                      </button>
                      <button onClick={() => openDetails(payment)} className="action-btn">
                        Details
                      </button>
                      <button onClick={() => handleDeletePayment(payment.id, payment.student_name)} className="action-btn-delete">
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Quick Record Payment Modal */}
      {isQuickPayOpen && quickPayPayment && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(15, 23, 42, 0.5)', 
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 1100, display: 'flex', justifyContent: 'center', alignItems: 'center' 
        }}>
          <div className="modal-enter" style={{ 
            backgroundColor: '#ffffff', width: '90%', maxWidth: '520px', 
            borderRadius: '24px', display: 'flex', flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)', overflow: 'hidden'
          }}>
            <div style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', padding: '24px 30px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '800' }}>Record Installment Payment</h3>
                <p style={{ margin: '4px 0 0 0', color: '#bfdbfe', fontSize: '13px' }}>{quickPayPayment.student_name} ({quickPayPayment.payment_frequency || 'Monthly'})</p>
              </div>
              <button onClick={closeQuickPay} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', width: '36px', height: '36px', borderRadius: '50%', fontSize: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                &times;
              </button>
            </div>

            <form onSubmit={handleQuickPaySubmit} style={{ padding: '25px 30px' }}>
              
              {/* Fee Math Summary Card */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '16px', marginBottom: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Total Fee</div>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#1e293b', marginTop: '2px' }}>₹{quickPayPayment.total_fee}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Paid So Far</div>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#0ba355', marginTop: '2px' }}>₹{quickPayPayment.total_paid}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Current Balance</div>
                  <div style={{ fontSize: '16px', fontWeight: '800', color: '#ef4444', marginTop: '2px' }}>₹{quickPayPayment.outstanding_balance}</div>
                </div>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Installment Amount to Pay (₹) <span style={{color: 'red'}}>*</span></label>
                <input 
                  type="number" 
                  step="0.01" 
                  value={quickPayForm.amount} 
                  onChange={(e) => setQuickPayForm({...quickPayForm, amount: e.target.value})} 
                  placeholder="e.g. 10000 or 15000"
                  required 
                  style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '15px', fontWeight: 'bold', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              {/* Dynamic Live Balance Preview */}
              {quickPayForm.amount && !isNaN(parseFloat(quickPayForm.amount)) && (
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '12px 15px', borderRadius: '12px', marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: '#166534' }}>New Remaining Balance After Payment:</span>
                  <span style={{ fontSize: '16px', fontWeight: '800', color: '#15803d' }}>
                    ₹{Math.max(0, parseFloat(quickPayPayment.outstanding_balance) - parseFloat(quickPayForm.amount)).toFixed(2)}
                  </span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Payment Date <span style={{color: 'red'}}>*</span></label>
                  <input 
                    type="date" 
                    value={quickPayForm.date} 
                    onChange={(e) => setQuickPayForm({...quickPayForm, date: e.target.value})} 
                    required 
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Payment Method <span style={{color: 'red'}}>*</span></label>
                  <select 
                    value={quickPayForm.payment_method} 
                    onChange={(e) => setQuickPayForm({...quickPayForm, payment_method: e.target.value})} 
                    required 
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none' }}
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Receipt / Ref No. <span style={{color: 'red'}}>*</span></label>
                  <input 
                    type="text" 
                    value={quickPayForm.receipt_number} 
                    onChange={(e) => setQuickPayForm({...quickPayForm, receipt_number: e.target.value})} 
                    placeholder="e.g. REC-1002"
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Received By (Staff) <span style={{color: 'red'}}>*</span></label>
                  <input 
                    type="text" 
                    value={quickPayForm.staff_name} 
                    onChange={(e) => setQuickPayForm({...quickPayForm, staff_name: e.target.value})} 
                    placeholder="e.g. Accountant"
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '15px', cursor: 'pointer', boxShadow: '0 8px 15px -4px rgba(37, 99, 235, 0.4)' }}
              >
                Save Payment & Update Remaining Balance
              </button>

              {quickPayStatus && (
                <div style={{ marginTop: '15px', padding: '12px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', backgroundColor: quickPayStatus.includes('Error') ? '#fee2e2' : '#dcfce7', color: quickPayStatus.includes('Error') ? '#991b1b' : '#166534', textAlign: 'center' }}>
                  {quickPayStatus}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* High-End Glass Modal Details */}
      {isModalOpen && selectedPayment && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(15, 23, 42, 0.4)', 
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' 
        }}>
          <div className="modal-enter" style={{ 
            backgroundColor: '#ffffff', width: '90%', maxWidth: '900px', maxHeight: '85vh', 
            borderRadius: '24px', display: 'flex', flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden'
          }}>
            
            {/* Modal Header */}
            <div className="details-modal-header">
              <div className="details-title-row">
                <div>
                  <h2 style={{ margin: '0 0 5px 0', fontSize: '24px', fontWeight: '800' }}>Student Payment Details</h2>
                  <p style={{ margin: 0, color: '#a7f3d0', fontSize: '14px' }}>
                    {selectedPayment.student_name} — Frequency: <strong>{selectedPayment.payment_frequency || 'Monthly'}</strong>
                  </p>
                </div>
                <button onClick={closeDetails} style={{ 
                  background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', 
                  width: '40px', height: '40px', borderRadius: '50%', fontSize: '24px', 
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.2s', flexShrink: 0
                }} onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.3)'}
                   onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}>
                  &times;
                </button>
              </div>

              <div className="details-actions-row">
                <button 
                  onClick={() => openQuickPay(selectedPayment)}
                  style={{ 
                    background: '#2563eb', border: 'none', color: 'white', 
                    padding: '8px 16px', borderRadius: '50px', fontSize: '13px', fontWeight: 'bold',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                  }}>
                  + Record Installment
                </button>
                <button 
                  onClick={() => navigate(`/edit-payment/${selectedPayment.id}`)}
                  style={{ 
                    background: 'white', border: 'none', color: '#059669', 
                    padding: '8px 16px', borderRadius: '50px', fontSize: '13px', fontWeight: 'bold',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                  }}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                  Edit Profile
                </button>
                <button 
                  onClick={() => handleDeletePayment(selectedPayment.id, selectedPayment.student_name)}
                  style={{ 
                    background: '#fee2e2', border: '1px solid #fecaca', color: '#991b1b', 
                    padding: '8px 16px', borderRadius: '50px', fontSize: '13px', fontWeight: 'bold',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                  }}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  Delete Profile
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div style={{ padding: '30px', overflowY: 'auto', background: '#f8fafc' }}>
              
              <div className="details-body-grid">
                
                {/* Left Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                  
                  {/* Admission Info & Learning Mode */}
                  <div style={{ background: 'white', padding: '25px', borderRadius: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', border: '1px solid #f1f5f9' }}>
                    
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' }}>Admission & Frequency Details</h3>
                    <div className="details-inner-grid" style={{ marginBottom: '20px' }}>
                      <div><div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Payment Profile ID</div><div style={{ fontWeight: '600', color: '#1e293b' }}>#{selectedPayment.id}</div></div>
                      <div><div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Student Name</div><div style={{ fontWeight: '600', color: '#1e293b' }}>{selectedPayment.student_name}</div></div>
                      <div><div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Course / Program</div><div style={{ fontWeight: '600', color: '#1e293b' }}>{selectedPayment.course_program || 'N/A'}</div></div>
                      <div><div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Payment Frequency</div><div style={{ fontWeight: '700', color: '#2563eb' }}>{selectedPayment.payment_frequency || 'Monthly'}</div></div>
                      <div><div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Assessment Fee (Separate)</div><div style={{ fontWeight: '600', color: '#64748b' }}>₹{selectedPayment.assessment_fee || '0.00'}</div></div>
                    </div>

                    <h3 style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' }}>Learning Mode</h3>
                    <div className="details-inner-grid">
                      <div><div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Mode of Learning</div><div style={{ fontWeight: '600', color: '#1e293b' }}>{selectedPayment.center === 'Online' ? 'Online' : 'Offline'}</div></div>
                      <div><div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold' }}>Center Location</div><div style={{ fontWeight: '600', color: '#1e293b' }}>{selectedPayment.center}</div></div>
                    </div>
                  </div>

                  {/* Payment History Breakdown */}
                  <div style={{ background: 'white', padding: '25px', borderRadius: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', border: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' }}>
                      <h3 style={{ margin: 0, fontSize: '13px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>Installment Payment History</h3>
                      <button onClick={() => openQuickPay(selectedPayment)} style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                        + Add Installment
                      </button>
                    </div>
                    {selectedPayment.history && selectedPayment.history.length > 0 ? (
                      <div className="table-responsive">
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '500px' }}>
                          <thead>
                          <tr>
                            <th style={{ padding: '10px 5px', textAlign: 'left', fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Date</th>
                            <th style={{ padding: '10px 5px', textAlign: 'left', fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Amount</th>
                            <th style={{ padding: '10px 5px', textAlign: 'left', fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Method</th>
                            <th style={{ padding: '10px 5px', textAlign: 'left', fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Receipt</th>
                            <th style={{ padding: '10px 5px', textAlign: 'left', fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Staff</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedPayment.history.map(h => (
                            <tr key={h.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '12px 5px', fontSize: '13px', color: '#334155' }}>{h.date}</td>
                              <td style={{ padding: '12px 5px', fontSize: '13px', fontWeight: 'bold', color: '#0ba355' }}>₹{h.amount}</td>
                              <td style={{ padding: '12px 5px', fontSize: '13px', color: '#334155' }}>
                                <span style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', fontSize: '11px' }}>{h.payment_method}</span>
                              </td>
                              <td style={{ padding: '12px 5px', fontSize: '13px', color: '#334155' }}>{h.receipt_number || '-'}</td>
                              <td style={{ padding: '12px 5px', fontSize: '13px', color: '#334155' }}>{h.staff_name || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8', fontSize: '13px', background: '#f8fafc', borderRadius: '8px' }}>
                        No transactions recorded yet.
                      </div>
                    )}
                  </div>

                  {/* Additional Notes */}
                  <div style={{ background: 'white', padding: '25px', borderRadius: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.02)', border: '1px solid #f1f5f9' }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' }}>Additional Notes</h3>
                    <div className="details-inner-grid">
                      <div style={{ marginBottom: '15px' }}>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '4px' }}>Fee Concession Details</div>
                        <div style={{ fontSize: '13px', color: '#334155', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>{selectedPayment.fee_concession_details || 'No records.'}</div>
                      </div>
                      <div style={{ marginBottom: '15px' }}>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '4px' }}>Special Instructions</div>
                        <div style={{ fontSize: '13px', color: '#334155', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>{selectedPayment.special_instructions || 'No records.'}</div>
                      </div>
                      <div style={{ marginBottom: '15px' }}>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '4px' }}>Parent Request</div>
                        <div style={{ fontSize: '13px', color: '#334155', background: '#f8fafc', padding: '10px', borderRadius: '8px' }}>{selectedPayment.parent_request || 'No records.'}</div>
                      </div>
                      <div style={{ marginBottom: '15px' }}>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 'bold', marginBottom: '4px' }}>Internal Office Notes</div>
                        <div style={{ fontSize: '13px', color: '#334155', background: '#fffbeb', border: '1px solid #fef3c7', padding: '10px', borderRadius: '8px' }}>{selectedPayment.internal_office_notes || 'No records.'}</div>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Right Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                  
                  {/* Automatic Status Card */}
                  <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: 'white', padding: '25px', borderRadius: '16px', boxShadow: '0 10px 25px rgba(15, 23, 42, 0.2)' }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>Financial Status Summary</h3>
                    
                    <div className="details-inner-grid">
                      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px' }}>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>Total Fee</div>
                        <div style={{ fontSize: '20px', fontWeight: '800' }}>₹{selectedPayment.total_fee}</div>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px' }}>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>Total Paid</div>
                        <div style={{ fontSize: '20px', fontWeight: '800', color: '#34d399' }}>₹{selectedPayment.total_paid}</div>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px' }}>
                        <div style={{ fontSize: '11px', color: '#fca5a5', textTransform: 'uppercase', marginBottom: '5px' }}>Remaining Balance</div>
                        <div style={{ fontSize: '20px', fontWeight: '800', color: selectedPayment.outstanding_balance > 0 ? '#fca5a5' : '#34d399' }}>
                          ₹{selectedPayment.outstanding_balance}
                        </div>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px' }}>
                        <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>Payment Status</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: selectedPayment.payment_status === 'Paid' ? '#34d399' : selectedPayment.payment_status === 'Partially Paid' ? '#fbbf24' : '#f87171' }}>
                          {selectedPayment.payment_status}
                        </div>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px' }}>
                        <div style={{ fontSize: '11px', color: '#fbbf24', textTransform: 'uppercase', marginBottom: '5px' }}>Next Payment Due</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#fbbf24' }}>{selectedPayment.next_due_date || 'N/A'}</div>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px' }}>
                        <div style={{ fontSize: '11px', color: '#ef4444', textTransform: 'uppercase', marginBottom: '5px' }}>Days Overdue</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#ef4444' }}>
                          {(() => {
                            if (selectedPayment.payment_status === 'Paid') return '0';
                            if (!selectedPayment.next_due_date) return 'N/A';
                            const due = new Date(selectedPayment.next_due_date);
                            due.setHours(0,0,0,0);
                            const today = new Date();
                            today.setHours(0,0,0,0);
                            const diffDays = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
                            return diffDays > 0 ? diffDays : '0';
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentPayments;

