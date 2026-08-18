import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="page-container">
      <div className="hero-section">
        <h1>Welcome to Our Learning Institution</h1>
        <p>Empowering the next generation of leaders and thinkers.</p>
        <Link to="/register" className="submit-btn hero-btn">
          Register Now
        </Link>
      </div>
    </div>
  );
}

export default Home;
