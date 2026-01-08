import React, { useState, useEffect } from 'react';
import './App.css';
import HomeScreen from './components/HomeScreen';
import SubcontractorList from './components/SubcontractorList';
import CreateSubcontractor from './components/CreateSubcontractor';
import SubcontractorDetail from './components/SubcontractorDetail';
import Settings from './components/Settings';

function App() {
  const [view, setView] = useState('home');
  const [selectedSubcontractor, setSelectedSubcontractor] = useState(null);
  const [autoOpenUpload, setAutoOpenUpload] = useState(false);
  const [logoSrc, setLogoSrc] = useState('/logo-white.png');
  const [logoError, setLogoError] = useState(false);

  const handleSubcontractorClick = (subcontractor) => {
    setSelectedSubcontractor(subcontractor.id);
    setView('detail');
  };

  const handleBackToHome = () => {
    setView('home');
    setSelectedSubcontractor(null);
    setAutoOpenUpload(false);
  };

  const handleBackToList = () => {
    setView('list');
    setSelectedSubcontractor(null);
    setAutoOpenUpload(false);
  };

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <div className="logo-container">
            {!logoError && (
              <img 
                src={logoSrc} 
                alt="AJ Home Builders" 
                className="logo" 
                onError={() => {
                  if (logoSrc.includes('.png')) {
                    setLogoSrc('/logo-white.jpg');
                  } else if (logoSrc.includes('.jpg')) {
                    setLogoSrc('/logo-white.jpeg');
                  } else if (logoSrc.includes('.jpeg')) {
                    setLogoSrc('/logo-white.svg');
                  } else {
                    setLogoError(true);
                  }
                }}
                onLoad={() => setLogoError(false)}
              />
            )}
          </div>
          <h1>Certificate Management</h1>
        </div>
        <nav>
          <button 
            onClick={() => setView('home')} 
            className={view === 'home' ? 'active' : ''}
          >
            Home
          </button>
          <button 
            onClick={() => setView('list')} 
            className={view === 'list' ? 'active' : ''}
          >
            All Subcontractors
          </button>
          <button 
            onClick={() => setView('create')} 
            className={view === 'create' ? 'active' : ''}
          >
            Create New
          </button>
          <button 
            onClick={() => setView('settings')} 
            className={view === 'settings' ? 'active' : ''}
          >
            Settings
          </button>
        </nav>
      </header>

      <main className="app-main">
        {view === 'home' && <HomeScreen onSubcontractorClick={handleSubcontractorClick} />}
        {view === 'list' && (
          <SubcontractorList 
            onSubcontractorClick={handleSubcontractorClick}
            onBack={handleBackToHome}
          />
        )}
        {view === 'create' && (
          <CreateSubcontractor 
            onSuccess={(subcontractorId) => {
              setSelectedSubcontractor(subcontractorId);
              setAutoOpenUpload(true);
              setView('detail');
            }}
            onCancel={handleBackToHome}
          />
        )}
        {view === 'detail' && selectedSubcontractor && (
          <SubcontractorDetail 
            subcontractorId={selectedSubcontractor}
            autoOpenUpload={autoOpenUpload}
            onUploadFlowHandled={() => setAutoOpenUpload(false)}
            onBack={handleBackToList}
            onSaveDates={handleBackToHome}
          />
        )}
        {view === 'settings' && (
          <Settings onBack={handleBackToHome} />
        )}
      </main>
    </div>
  );
}

export default App;

