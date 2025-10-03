import React, { useState } from 'react';
import './Popup.css';
import Logo from './Logo';

const Popup = () => {
  const [activeTab, setActiveTab] = useState('how-to');

  return (
    <div className="popup-container">
      <div className="popup-header">
        <Logo />
        <h1 className="popup-title">
          YouTube to SoYouTube to LinkedIn & Twitter Post Generator
        </h1>
        <p className="popup-version">v1.0.0</p>
      </div>

      <div className="popup-tabs">
        <button
          className={`popup-tab ${
            activeTab === 'how-to' ? 'popup-tab--active' : ''
          }`}
          onClick={() => setActiveTab('how-to')}
        >
          How to Use
        </button>
        <button
          className={`popup-tab ${
            activeTab === 'features' ? 'popup-tab--active' : ''
          }`}
          onClick={() => setActiveTab('features')}
        >
          Features
        </button>
        <button
          className={`popup-tab ${
            activeTab === 'about' ? 'popup-tab--active' : ''
          }`}
          onClick={() => setActiveTab('about')}
        >
          About
        </button>
      </div>

      <div className="popup-content">
        {activeTab === 'how-to' && (
          <div className="popup-section">
            <h2 className="popup-section-title">How to Use</h2>
            <div className="popup-steps">
              <div className="popup-step">
                <div className="popup-step-number">1</div>
                <div className="popup-step-content">
                  <h3>Open a YouTube Video</h3>
                  <p>
                    Navigate to any YouTube video or Short you want to share on
                    social media.
                  </p>
                </div>
              </div>
              <div className="popup-step">
                <div className="popup-step-number">2</div>
                <div className="popup-step-content">
                  <h3>Find the Generator</h3>
                  <p>
                    Look for the post generator panel on the right side of the
                    video (or floating on Shorts).
                  </p>
                </div>
              </div>
              <div className="popup-step">
                <div className="popup-step-number">3</div>
                <div className="popup-step-content">
                  <h3>Choose Your Platform</h3>
                  <p>
                    Select LinkedIn or Twitter, then customize style and length
                    options.
                  </p>
                </div>
              </div>
              <div className="popup-step">
                <div className="popup-step-number">4</div>
                <div className="popup-step-content">
                  <h3>Generate & Copy</h3>
                  <p>
                    Click "Generate Post" and your AI-powered social post will
                    be ready to copy!
                  </p>
                </div>
              </div>
            </div>
            <div className="popup-tip">
              <span className="popup-tip-icon">💡</span>
              <p>
                <strong>Pro Tip:</strong> Use the Settings gear icon to add
                custom instructions and fine-tune your posts!
              </p>
            </div>
          </div>
        )}

        {activeTab === 'features' && (
          <div className="popup-section">
            <h2 className="popup-section-title">Features</h2>
            <div className="popup-features">
              <div className="popup-feature">
                <div className="popup-feature-icon">🤖</div>
                <div>
                  <h3>AI-Powered Content</h3>
                  <p>
                    Intelligent post generation using AI to create engaging,
                    platform-specific content.
                  </p>
                </div>
              </div>
              <div className="popup-feature">
                <div className="popup-feature-icon">📝</div>
                <div>
                  <h3>Multiple Platforms</h3>
                  <p>
                    Generate posts for LinkedIn (professional) or Twitter/X
                    (threads or single tweets).
                  </p>
                </div>
              </div>
              <div className="popup-feature">
                <div className="popup-feature-icon">🎨</div>
                <div>
                  <h3>6 Writing Styles</h3>
                  <p>
                    Professional, Casual, Storytelling, Educational, Funny, or
                    Controversial tones.
                  </p>
                </div>
              </div>
              <div className="popup-feature">
                <div className="popup-feature-icon">📏</div>
                <div>
                  <h3>Flexible Length</h3>
                  <p>
                    Choose from Tiny, Short, Medium, or Long post formats to fit
                    your needs.
                  </p>
                </div>
              </div>
              <div className="popup-feature">
                <div className="popup-feature-icon">⚙️</div>
                <div>
                  <h3>Custom Instructions</h3>
                  <p>
                    Add your own instructions to guide the AI (hashtags, focus
                    areas, tone adjustments).
                  </p>
                </div>
              </div>
              <div className="popup-feature">
                <div className="popup-feature-icon">📋</div>
                <div>
                  <h3>One-Click Copy</h3>
                  <p>
                    Instantly copy generated posts to clipboard and paste
                    anywhere.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="popup-section">
            <h2 className="popup-section-title">About</h2>
            <div className="popup-about">
              <p className="popup-about-description">
                YouTube to SoYouTube to LinkedIn & Twitter Post Generator helps
                content creators, marketers, and professionals transform YouTube
                videos into engaging social media content in seconds.
              </p>
              <div className="popup-about-stats">
                <div className="popup-stat">
                  <div className="popup-stat-value">2</div>
                  <div className="popup-stat-label">Platforms</div>
                </div>
                <div className="popup-stat">
                  <div className="popup-stat-value">6</div>
                  <div className="popup-stat-label">Styles</div>
                </div>
                <div className="popup-stat">
                  <div className="popup-stat-value">AI</div>
                  <div className="popup-stat-label">Powered</div>
                </div>
              </div>
              <div className="popup-info">
                <div className="popup-info-row">
                  <span className="popup-info-label">Version:</span>
                  <span className="popup-info-value">1.0.0</span>
                </div>
                <div className="popup-info-row">
                  <span className="popup-info-label">Works on:</span>
                  <span className="popup-info-value">
                    YouTube videos & Shorts
                  </span>
                </div>
                <div className="popup-info-row">
                  <span className="popup-info-label">Status:</span>
                  <span className="popup-status popup-status--active">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Popup;
