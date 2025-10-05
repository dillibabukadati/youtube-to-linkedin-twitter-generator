import '../../styles/tailwind.css';

import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import GearIcon from './GearIcon';

// Social Post Generator Component that gets injected into YouTube
const SocialPostGenerator = () => {
  const [platform, setPlatform] = useState('linkedin');
  const [output, setOutput] = useState('');
  const [editableOutput, setEditableOutput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [transcriptStatus, setTranscriptStatus] = useState(null);

  // New settings state
  const [style, setStyle] = useState('professional');
  const [length, setLength] = useState('medium');
  const [showSettings, setShowSettings] = useState(false);
  const [addVideoLink, setAddVideoLink] = useState(false);
  const [customInstructions, setCustomInstructions] = useState('');
  const [twitterStyle, setTwitterStyle] = useState('single'); // 'single' or 'thread'
  const [isMinimized, setIsMinimized] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);

  // Load settings from chrome.storage on mount
  useEffect(() => {
    chrome.storage.local.get(
      [
        'style',
        'length',
        'addVideoLink',
        'customInstructions',
        'twitterStyle',
        'isMinimized',
      ],
      (result) => {
        if (result.style) setStyle(result.style);
        if (result.length) setLength(result.length);
        if (result.addVideoLink !== undefined)
          setAddVideoLink(result.addVideoLink);
        if (result.customInstructions)
          setCustomInstructions(result.customInstructions);
        if (result.twitterStyle) setTwitterStyle(result.twitterStyle);
        if (result.isMinimized !== undefined)
          setIsMinimized(result.isMinimized);
      }
    );
  }, []);

  // Save settings to chrome.storage whenever they change
  useEffect(() => {
    chrome.storage.local.set({
      style,
      length,
      addVideoLink,
      customInstructions,
      twitterStyle,
      isMinimized,
    });
  }, [
    style,
    length,
    addVideoLink,
    customInstructions,
    twitterStyle,
    isMinimized,
  ]);

  useEffect(() => {
    // Get video info from current YouTube page or localhost dev page
    const getVideoInfo = () => {
      const isShorts = window.location.pathname.includes('/shorts/');

      let titleEl, channelEl, videoId;

      if (isShorts) {
        // Shorts page selectors
        titleEl =
          document.querySelector(
            'ytd-reel-player-header-renderer h2#video-title yt-formatted-string'
          ) ||
          document.querySelector(
            'ytd-reel-player-header-renderer h2 yt-formatted-string'
          ) ||
          document.querySelector(
            'ytd-reel-video-renderer[is-active] #title yt-formatted-string'
          ) ||
          document.querySelector('h2.reel-video-title yt-formatted-string');

        channelEl =
          document.querySelector(
            'ytd-reel-player-header-renderer #channel-name a'
          ) ||
          document.querySelector(
            'ytd-reel-video-renderer[is-active] #channel-name a'
          ) ||
          document.querySelector(
            'ytd-reel-player-header-renderer ytd-channel-name a'
          ) ||
          document.querySelector('.reel-player-header ytd-channel-name a');

        // Extract video ID from URL for Shorts
        const shortsMatch =
          window.location.pathname.match(/\/shorts\/([^/?]+)/);
        videoId = shortsMatch ? shortsMatch[1] : null;
      } else {
        // Regular video page selectors
        titleEl =
          document.querySelector('h1.ytd-watch-metadata yt-formatted-string') ||
          document.querySelector('.video-title');
        channelEl =
          document.querySelector('ytd-channel-name a') ||
          document.querySelector('.channel-name');
        videoId =
          new URL(window.location.href).searchParams.get('v') ||
          'dev-test-video';
      }

      // Build robust fallbacks so Shorts never get stuck on Loading...
      const resolvedTitle =
        titleEl?.textContent?.trim() ||
        // Fallback to document.title (remove trailing " - YouTube")
        document.title.replace(/\s*-\s*YouTube$/i, '').trim() ||
        'YouTube Short';

      const resolvedChannel =
        channelEl?.textContent?.trim() ||
        // Additional fallback selectors occasionally used by Shorts
        document
          .querySelector(
            'ytd-reel-player-header-renderer a.yt-simple-endpoint.yt-formatted-string'
          )
          ?.textContent?.trim() ||
        '';

      if (videoId) {
        const info = {
          title: resolvedTitle,
          channelName: resolvedChannel,
          videoId: videoId,
        };
        console.log('Video info detected:', info);
        setVideoInfo(info);
        // Don't fetch transcript automatically - wait for user to click Generate
      }
    };

    // Initial load
    setTimeout(getVideoInfo, 1000);

    // Listen for YouTube navigation changes
    const handleNavigation = () => {
      setTimeout(getVideoInfo, 1000);
    };

    window.addEventListener('yt-navigate-finish', handleNavigation);
    return () =>
      window.removeEventListener('yt-navigate-finish', handleNavigation);
  }, []);

  // AI Loading animation - cycle through stages
  useEffect(() => {
    if (isLoading) {
      setLoadingStage(transcriptStatus === 'loading' ? 0 : 1);
      const interval = setInterval(() => {
        setLoadingStage((prev) => {
          // If fetching transcript, stay on stage 0-1, otherwise cycle through 1-4
          if (transcriptStatus === 'loading') {
            return prev === 0 ? 1 : 0;
          }
          return ((prev - 1 + 1) % 4) + 1; // Cycle through 1,2,3,4
        });
      }, 2000); // Change stage every 2 seconds
      return () => clearInterval(interval);
    }
  }, [isLoading, transcriptStatus]);

  const autoGeneratePost = async (transcript, title) => {
    setIsLoading(true);
    setOutput('');

    try {
      console.log('Requesting post generation from background script...');

      // Send message to background script to generate post
      chrome.runtime.sendMessage(
        {
          action: 'generatePost',
          platform: platform,
          videoInfo: {
            title: videoInfo?.title,
            channelName: videoInfo?.channelName,
            transcript: transcript,
            videoId: videoInfo?.videoId,
          },
          settings: {
            style,
            length,
            addVideoLink,
            customInstructions,
            twitterStyle,
          },
        },
        (response) => {
          console.log('Received generated post from background:', response);

          if (chrome.runtime.lastError) {
            console.error('Runtime error:', chrome.runtime.lastError);
            setOutput('Error generating content. Please try again.');
            setIsLoading(false);
            return;
          }

          if (response?.success && response?.content) {
            setOutput(response.content);
            setEditableOutput(response.content);
          } else {
            const errorMsg = 'Error generating content. Please try again.';
            setOutput(errorMsg);
            setEditableOutput(errorMsg);
          }
          setIsLoading(false);
        }
      );
    } catch (error) {
      console.error('Generation error:', error);
      const errorMsg = 'Error generating content. Please try again.';
      setOutput(errorMsg);
      setEditableOutput(errorMsg);
      setIsLoading(false);
    }
  };

  const handleGenerateClick = async () => {
    if (!videoInfo) return;

    // Check if we already have transcript
    if (videoInfo.transcript) {
      autoGeneratePost(videoInfo.transcript, videoInfo.title);
      return;
    }

    // Fetch transcript first
    setTranscriptStatus('loading');
    setIsLoading(true);

    try {
      console.log('Fetching transcript before generation...');

      await new Promise((resolve) => {
        chrome.runtime.sendMessage(
          { action: 'fetchTranscript', videoId: videoInfo.videoId },
          (response) => {
            if (chrome.runtime.lastError) {
              console.error('Runtime error:', chrome.runtime.lastError);
              resolve();
              return;
            }

            if (response?.success && response?.transcript) {
              setVideoInfo((prev) =>
                prev ? { ...prev, transcript: response.transcript } : null
              );
              setTranscriptStatus('loaded');
              // Generate post with the fetched transcript
              autoGeneratePost(response.transcript, videoInfo.title);
            } else {
              console.log('No transcript available, using fallback');
              const fallbackContent = `Video: "${videoInfo.title}" by ${videoInfo.channelName}

This is a YouTube video that covers important topics and provides valuable insights. The content discusses key concepts and practical applications that viewers can learn from and apply in their own contexts.

Key points covered:
- Important concepts and ideas
- Practical applications and examples
- Real-world insights and experiences
- Actionable advice and recommendations

This video offers valuable content that can benefit viewers looking to learn and grow in this area.`;
              setVideoInfo((prev) =>
                prev ? { ...prev, transcript: fallbackContent } : null
              );
              setTranscriptStatus('loaded');
              // Generate post with fallback content
              autoGeneratePost(fallbackContent, videoInfo.title);
            }
            resolve();
          }
        );
      });
    } catch (error) {
      console.error('Error fetching transcript:', error);
      setIsLoading(false);
      setTranscriptStatus('error');
    }
  };

  const handleRegenerate = () => {
    if (videoInfo?.transcript) {
      autoGeneratePost(videoInfo.transcript, videoInfo.title);
    }
  };
  
  const handleEditableChange = (e) => {
    // Get the plain text content from the contentEditable div
    const textContent = e.target.innerText || e.target.textContent || '';
    setEditableOutput(textContent);
  };

  const handleCopy = async () => {
    if (editableOutput) {
      try {
        await navigator.clipboard.writeText(editableOutput);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } catch (error) {
        console.error('Failed to copy:', error);
      }
    }
  };

  // Twitter character limit handling
  const TWITTER_CHAR_LIMIT = 280;
  
  // Helper function to get actual character count (without formatting)
  const getActualCharacterCount = (text) => {
    // Remove markdown formatting and convert to plain text
    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold formatting
      .replace(/\*(.*?)\*/g, '$1')     // Remove italic formatting
      .replace(/\n/g, ' ')             // Convert newlines to spaces
      .replace(/^- (.+)$/gm, '$1')     // Remove bullet points
      .replace(/^(\d+)\. (.+)$/gm, '$2'); // Remove numbered lists
    
    // Create a temporary div to strip any remaining HTML and get pure text
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = cleanText;
    const actualText = tempDiv.textContent || tempDiv.innerText || '';
    
    return actualText.trim().length;
  };
  
  const truncateForTwitter = (text) => {
    const actualLength = getActualCharacterCount(text);
    if (actualLength <= TWITTER_CHAR_LIMIT) {
      return text;
    }
    
    // Smart truncation strategy:
    // 1. Try to preserve hashtags at the end
    // 2. Cut at sentence boundaries when possible
    // 3. Add ellipsis
    
    const hashtagRegex = /#\w+/g;
    const hashtags = text.match(hashtagRegex) || [];
    const hashtagsText = hashtags.join(' ');
    
    // Reserve space for hashtags and ellipsis
    const reservedSpace = hashtagsText.length + 3; // 3 for "..."
    const availableSpace = TWITTER_CHAR_LIMIT - reservedSpace;
    
    if (availableSpace < 50) {
      // If hashtags take too much space, just truncate normally
      return text.substring(0, TWITTER_CHAR_LIMIT - 3) + '...';
    }
    
    // Remove hashtags from original text for processing
    let textWithoutHashtags = text.replace(hashtagRegex, '').trim();
    
    if (textWithoutHashtags.length <= availableSpace) {
      return textWithoutHashtags + ' ' + hashtagsText;
    }
    
    // Try to cut at sentence boundary
    const sentences = textWithoutHashtags.split(/[.!?]\s+/);
    let truncatedText = '';
    
    for (let sentence of sentences) {
      if ((truncatedText + sentence + '. ').length <= availableSpace) {
        truncatedText += sentence + '. ';
      } else {
        break;
      }
    }
    
    // If no complete sentences fit, cut at word boundary
    if (truncatedText.length < 50) {
      const words = textWithoutHashtags.split(' ');
      truncatedText = '';
      
      for (let word of words) {
        if ((truncatedText + word + ' ').length <= availableSpace) {
          truncatedText += word + ' ';
        } else {
          break;
        }
      }
    }
    
    truncatedText = truncatedText.trim();
    
    // Add ellipsis and hashtags
    return truncatedText + '...' + (hashtagsText ? ' ' + hashtagsText : '');
  };
  
  const createTwitterThread = (text) => {
    const tweets = [];
    const hashtagRegex = /#\w+/g;
    const hashtags = text.match(hashtagRegex) || [];
    const hashtagsText = hashtags.join(' ');
    
    // Remove hashtags from text for processing
    let textWithoutHashtags = text.replace(hashtagRegex, '').trim();
    
    // Reserve space for thread numbering (e.g., "1/3 ") and hashtags on last tweet
    const threadNumberSpace = 4; // "1/X "
    const hashtagSpace = hashtagsText.length;
    
    let currentTweet = '';
    const sentences = textWithoutHashtags.split(/[.!?]\s+/);
    
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i] + (i < sentences.length - 1 ? '. ' : '');
      const isLastSentence = i === sentences.length - 1;
      const spaceNeeded = threadNumberSpace + (isLastSentence ? hashtagSpace + 1 : 0);
      
      if ((currentTweet + sentence).length <= TWITTER_CHAR_LIMIT - spaceNeeded) {
        currentTweet += sentence;
      } else {
        if (currentTweet.trim()) {
          tweets.push(currentTweet.trim());
        }
        currentTweet = sentence;
      }
    }
    
    if (currentTweet.trim()) {
      tweets.push(currentTweet.trim());
    }
    
    // Add thread numbering and hashtags to last tweet
    return tweets.map((tweet, index) => {
      const threadNumber = `${index + 1}/${tweets.length} `;
      const isLastTweet = index === tweets.length - 1;
      return threadNumber + tweet + (isLastTweet && hashtagsText ? ' ' + hashtagsText : '');
    });
  };
  
  const handlePostOnTwitter = () => {
    if (editableOutput) {
      let contentToPost;
      const actualCharCount = getActualCharacterCount(editableOutput);
      
      if (twitterStyle === 'thread' && actualCharCount > TWITTER_CHAR_LIMIT) {
        // Create thread
        const threadTweets = createTwitterThread(editableOutput);
        contentToPost = threadTweets.join('\n\n--- THREAD BREAK ---\n\n');
      } else {
        // Single tweet with smart truncation
        contentToPost = truncateForTwitter(editableOutput);
      }
      
      // Encode the content for URL parameter
      const encodedContent = encodeURIComponent(contentToPost);
      const twitterUrl = `https://x.com/home?content=${encodedContent}&isThread=${twitterStyle === 'thread' && actualCharCount > TWITTER_CHAR_LIMIT}`;
      
      // Open Twitter in a new tab
      window.open(twitterUrl, '_blank');
    }
  };

  return (
    <div
      className={`social-post-generator ${
        isMinimized ? 'social-post-generator--minimized' : ''
      }`}
    >
      {isMinimized ? (
        // Minimized view
        <div className="social-post-generator__minimized">
          <div
            className="social-post-generator__minimized-content"
            onClick={() => setIsMinimized(false)}
          >
            <span className="social-post-generator__minimized-title">
              ✨ Generate Viral Post
            </span>
            <button
              className="social-post-generator__expand-button"
              aria-label="Expand"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="15 3 21 3 21 9" />
                <polyline points="9 21 3 21 3 15" />
                <line x1="21" y1="3" x2="14" y2="10" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        // Expanded view
        <>
          <div className="social-post-generator__header">
            <h2 className="social-post-generator__title">
              Turn YouTube Videos into Viral LinkedIn Posts & Tweets
            </h2>
            <button
              className="social-post-generator__minimize-button"
              onClick={() => setIsMinimized(true)}
              aria-label="Minimize"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="4 14 10 14 10 20" />
                <polyline points="20 10 14 10 14 4" />
                <line x1="14" y1="10" x2="21" y2="3" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </svg>
            </button>
          </div>

          <div className="social-post-generator__content">
            {!videoInfo && (
              <div className="social-post-generator__waiting">
                <div className="social-post-generator__spinner"></div>
                <span>Loading...</span>
              </div>
            )}

            {videoInfo && (
              <>
                <div className="social-post-generator__controls">
                  <select
                    className="social-post-generator__dropdown"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    disabled={isLoading}
                  >
                    <option value="linkedin">LinkedIn</option>
                    <option value="twitter">Twitter</option>
                  </select>
                  <button
                    className="social-post-generator__generate-button"
                    onClick={handleGenerateClick}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Generating...' : 'Generate Post'}
                  </button>
                </div>

                {/* Style, Length, and Settings Row */}
                <div className="social-post-generator__options">
                  <select
                    className="social-post-generator__option-select"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    disabled={isLoading}
                  >
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="storytelling">Storytelling</option>
                    <option value="educational">Educational</option>
                    <option value="funny">Funny</option>
                    <option value="controversial">Controversial</option>
                  </select>

                  <select
                    className="social-post-generator__option-select"
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    disabled={isLoading}
                  >
                    <option value="tiny">Tiny</option>
                    <option value="short">Short</option>
                    <option value="medium">Medium</option>
                    <option value="long">Long</option>
                  </select>

                  <button
                    className="social-post-generator__settings-button"
                    onClick={() => setShowSettings(!showSettings)}
                    disabled={isLoading}
                  >
                    <GearIcon />
                    Settings
                  </button>
                </div>

                {/* Settings Modal */}
                {showSettings && (
                  <div className="social-post-generator__settings-modal">
                    <div className="social-post-generator__settings-header">
                      <h3>Post Settings</h3>
                      <button
                        className="social-post-generator__close-button"
                        onClick={() => setShowSettings(false)}
                      >
                        ×
                      </button>
                    </div>

                    <div className="social-post-generator__settings-content">
                      <label className="social-post-generator__checkbox-label">
                        <input
                          type="checkbox"
                          checked={addVideoLink}
                          onChange={(e) => setAddVideoLink(e.target.checked)}
                        />
                        <span>Add video link to post</span>
                      </label>

                      {/* Twitter Style Selection */}
                      <div className="social-post-generator__radio-group">
                        <label className="social-post-generator__radio-group-label">
                          Twitter/X Post Style
                        </label>
                        <div className="social-post-generator__radio-options">
                          <label className="social-post-generator__radio-label">
                            <input
                              type="radio"
                              name="twitterStyle"
                              value="single"
                              checked={twitterStyle === 'single'}
                              onChange={(e) => setTwitterStyle(e.target.value)}
                            />
                            <span>Single Tweet</span>
                          </label>
                          <label className="social-post-generator__radio-label">
                            <input
                              type="radio"
                              name="twitterStyle"
                              value="thread"
                              checked={twitterStyle === 'thread'}
                              onChange={(e) => setTwitterStyle(e.target.value)}
                            />
                            <span>Thread (Multiple Tweets)</span>
                          </label>
                        </div>
                      </div>

                      <div className="social-post-generator__textarea-group">
                        <label htmlFor="customInstructions">
                          Custom Instructions
                        </label>
                        <textarea
                          id="customInstructions"
                          className="social-post-generator__textarea"
                          value={customInstructions}
                          onChange={(e) =>
                            setCustomInstructions(e.target.value)
                          }
                          placeholder="Add any specific instructions for the AI (e.g., tone, specific hashtags, focus areas...)"
                          rows="4"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {isLoading && (
                  <div className="social-post-generator__ai-loader">
                    <div className="social-post-generator__ai-brain">
                      <div className="social-post-generator__ai-pulse"></div>
                      <div className="social-post-generator__ai-spark social-post-generator__ai-spark--1"></div>
                      <div className="social-post-generator__ai-spark social-post-generator__ai-spark--2"></div>
                      <div className="social-post-generator__ai-spark social-post-generator__ai-spark--3"></div>
                      <svg
                        width="48"
                        height="48"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M12 2L2 7L12 12L22 7L12 2Z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="social-post-generator__ai-icon-layer"
                        />
                        <path
                          d="M2 17L12 22L22 17"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="social-post-generator__ai-icon-layer"
                        />
                        <path
                          d="M2 12L12 17L22 12"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="social-post-generator__ai-icon-layer"
                        />
                      </svg>
                    </div>
                    <div className="social-post-generator__ai-text">
                      {transcriptStatus === 'loading' &&
                        (loadingStage === 0 || loadingStage === 1) && (
                          <span className="social-post-generator__ai-stage">
                            📥 Fetching video transcript
                            <span className="social-post-generator__ai-dots"></span>
                          </span>
                        )}
                      {transcriptStatus !== 'loading' && loadingStage === 1 && (
                        <span className="social-post-generator__ai-stage">
                          🧠 Analyzing video transcript
                          <span className="social-post-generator__ai-dots"></span>
                        </span>
                      )}
                      {transcriptStatus !== 'loading' && loadingStage === 2 && (
                        <span className="social-post-generator__ai-stage">
                          ✨ Extracting key insights
                          <span className="social-post-generator__ai-dots"></span>
                        </span>
                      )}
                      {transcriptStatus !== 'loading' && loadingStage === 3 && (
                        <span className="social-post-generator__ai-stage">
                          ✍️ Crafting viral content
                          <span className="social-post-generator__ai-dots"></span>
                        </span>
                      )}
                      {transcriptStatus !== 'loading' && loadingStage === 4 && (
                        <span className="social-post-generator__ai-stage">
                          🎯 Polishing your post
                          <span className="social-post-generator__ai-dots"></span>
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {output && !isLoading && (
              <div className="social-post-generator__result">
                {platform === 'twitter' && (() => {
                  const actualCharCount = getActualCharacterCount(editableOutput);
                  return (
                    <div className="social-post-generator__character-count">
                      <span className={`social-post-generator__char-indicator ${
                        actualCharCount > TWITTER_CHAR_LIMIT ? 'social-post-generator__char-indicator--over' : 
                        actualCharCount > TWITTER_CHAR_LIMIT * 0.9 ? 'social-post-generator__char-indicator--warning' : ''
                      }`}>
                        {actualCharCount}/{TWITTER_CHAR_LIMIT} characters
                      </span>
                      {actualCharCount > TWITTER_CHAR_LIMIT && (
                        <span className="social-post-generator__char-warning">
                          {twitterStyle === 'thread' ? '📝 Will create thread' : '✂️ Will be truncated'}
                        </span>
                      )}
                    </div>
                  );
                })()}
                <div
                  className="social-post-generator__editable-output"
                  contentEditable={true}
                  onInput={handleEditableChange}
                  onBlur={handleEditableChange}
                  suppressContentEditableWarning={true}
                  dangerouslySetInnerHTML={{
                    __html: editableOutput
                      ? editableOutput
                          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                          .replace(/\*(.*?)\*/g, '<em>$1</em>')
                          .replace(/\n/g, '<br>')
                          .replace(/^- (.+)$/gm, '• $1')
                          .replace(/^(\d+)\. (.+)$/gm, '$1. $2')
                      : '',
                  }}
                  data-placeholder={!editableOutput ? "Generated content will appear here..." : ""}
                />
                <div className="social-post-generator__actions">
                  <button
                    className={`social-post-generator__copy-button ${
                      isCopied
                        ? 'social-post-generator__copy-button--copied'
                        : ''
                    }`}
                    onClick={handleCopy}
                    title={isCopied ? 'Copied!' : 'Copy to Clipboard'}
                  >
                    {isCopied ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                    )}
                  </button>
                  {platform === 'twitter' && (
                    <button
                      className="social-post-generator__twitter-button"
                      onClick={handlePostOnTwitter}
                      title="Post on Twitter"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"></path>
                      </svg>
                      Post on Twitter
                    </button>
                  )}
                  <button
                    className="social-post-generator__regenerate-button"
                    onClick={handleRegenerate}
                  >
                    🔄 Regenerate
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// Wait for YouTube sidebar element with timeout
const waitForElement = (selectors, timeout = 10000) => {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const checkForElement = () => {
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) {
          console.log(`Found YouTube sidebar with selector: ${selector}`);
          resolve(element);
          return;
        }
      }

      if (Date.now() - startTime > timeout) {
        reject(
          new Error(
            `Timeout waiting for YouTube sidebar. Tried selectors: ${selectors.join(
              ', '
            )}`
          )
        );
        return;
      }

      setTimeout(checkForElement, 100);
    };

    checkForElement();
  });
};

// Flag to prevent concurrent injections
let isInjecting = false;

// Inject the React component into YouTube's sidebar or Shorts navigation
const injectGeneratorPanel = async () => {
  // Prevent multiple concurrent injections
  if (isInjecting) {
    console.log('Injection already in progress, skipping...');
    return;
  }

  isInjecting = true;

  try {
    const isShorts = window.location.pathname.includes('/shorts/');

    // Different panel IDs for shorts and regular videos
    const shortsPanelId = 'social-post-generator-panel-shorts';
    const videoPanelId = 'social-post-generator-panel-video';

    const shortsPanel = document.getElementById(shortsPanelId);
    const videoPanel = document.getElementById(videoPanelId);

    if (isShorts) {
      // On shorts page - show shorts panel, hide video panel
      if (videoPanel) {
        videoPanel.style.display = 'none';
      }

      if (shortsPanel) {
        shortsPanel.style.display = 'block';
        console.log('Shorts panel already exists, showing it');
        return;
      }

      console.log('Creating shorts panel...');

      try {
        // For Shorts, inject as a fixed floating panel
        const shortsSelectors = [
          '.navigation-container.style-scope.ytd-shorts',
          'ytd-shorts .navigation-container',
          'ytd-reel-video-renderer[is-active]',
          '#shorts-container',
        ];

        // Wait for shorts container to ensure page is loaded
        await waitForElement(shortsSelectors, 5000);

        // Create container for React component
        const container = document.createElement('div');
        container.id = shortsPanelId;
        container.style.cssText = `
        position: fixed;
        right: 10px;
        top: 10%;
        width: 360px;
        max-width: 90vw;
        z-index: 2100;
        animation: slideInRight 0.3s ease-out;
      `;

        document.body.appendChild(container);

        // Render React component
        const root = createRoot(container);
        root.render(<SocialPostGenerator />);

        console.log(
          '✅ Social Post Generator successfully injected into YouTube Shorts'
        );
      } catch (error) {
        console.error('❌ Failed to inject shorts panel:', error);
      }
    } else {
      // On regular video page - show video panel, hide shorts panel
      if (shortsPanel) {
        shortsPanel.style.display = 'none';
      }

      if (videoPanel) {
        videoPanel.style.display = 'block';
        console.log('Video panel already exists, showing it');
        return;
      }

      console.log('Creating video panel...');

      try {
        // Try multiple selectors for YouTube sidebar
        const sidebarSelectors = [
          '#columns #secondary',
          '#fixed-columns-secondary #secondary',
          '#secondary',
          'ytd-watch-flexy #secondary',
          'ytd-watch-flexy #columns #secondary',
        ];

        const secondary = await waitForElement(sidebarSelectors);

        // Create container for React component
        const container = document.createElement('div');
        container.id = videoPanelId;
        container.style.cssText = `
        width: 100%;
        margin-bottom: 16px;
        order: -1;
        animation: slideIn 0.3s ease-out;
      `;

        // Try different insertion points
        const fixedSecondary = secondary.querySelector('#fixed-secondary');
        const secondaryInner = secondary.querySelector('#secondary-inner');
        const related = secondary.querySelector('#related');

        if (fixedSecondary && secondaryInner) {
          secondaryInner.prepend(container);
          console.log('Inserted into #secondary-inner');
        } else if (secondaryInner) {
          secondaryInner.prepend(container);
          console.log('Inserted into #secondary-inner (no fixed-secondary)');
        } else if (related) {
          related.prepend(container);
          console.log('Inserted into #related');
        } else {
          secondary.prepend(container);
          console.log('Inserted into #secondary');
        }

        // Render React component
        const root = createRoot(container);
        root.render(<SocialPostGenerator />);

        console.log(
          '✅ Social Post Generator successfully injected into YouTube sidebar'
        );
      } catch (error) {
        console.error('❌ Failed to inject video panel:', error);
      }
    }
  } finally {
    // Reset the flag after injection completes or fails
    isInjecting = false;
  }
};

// Debounce timer for init
let initTimeout = null;

// Initialize when on a video page, shorts page, or localhost dev page
const init = () => {
  // Debounce: clear any pending init calls
  if (initTimeout) {
    clearTimeout(initTimeout);
  }

  initTimeout = setTimeout(() => {
    console.log(
      'Content script init - current path:',
      window.location.pathname
    );
    console.log('Current URL:', window.location.href);

    const isYouTubeVideo =
      window.location.pathname === '/watch' ||
      window.location.pathname.includes('/watch');
    const isYouTubeShorts = window.location.pathname.includes('/shorts/');
    const isLocalhostDev = window.location.hostname === 'localhost';

    if (isYouTubeVideo || isYouTubeShorts || isLocalhostDev) {
      console.log('On video/shorts page or localhost dev, injecting panel...');
      injectGeneratorPanel();
    } else {
      console.log('Not on a video or shorts page, hiding panels...');
      // Hide both panels when not on video/shorts pages
      const shortsPanelId = 'social-post-generator-panel-shorts';
      const videoPanelId = 'social-post-generator-panel-video';

      const shortsPanel = document.getElementById(shortsPanelId);
      const videoPanel = document.getElementById(videoPanelId);

      if (shortsPanel) {
        shortsPanel.style.display = 'none';
        console.log('Hiding shorts panel');
      }
      if (videoPanel) {
        videoPanel.style.display = 'none';
        console.log('Hiding video panel');
      }
    }
  }, 300); // Wait 300ms before executing
};

// Listen for YouTube navigation
window.addEventListener('yt-navigate-finish', () => {
  console.log('YouTube navigation detected');
  init();
});

// Also listen for popstate (back/forward navigation)
window.addEventListener('popstate', () => {
  console.log('Browser navigation detected');
  init();
});

// Additional URL change detection for Shorts (using History API monitoring)
let lastUrl = window.location.href;
const urlChangeObserver = new MutationObserver(() => {
  const currentUrl = window.location.href;
  if (currentUrl !== lastUrl) {
    console.log('URL changed from', lastUrl, 'to', currentUrl);
    const oldUrl = lastUrl;
    lastUrl = currentUrl;

    // Check both old and new URLs
    const wasVideoOrShorts =
      oldUrl.includes('/watch') || oldUrl.includes('/shorts/');
    const isVideoOrShorts =
      currentUrl.includes('/watch') || currentUrl.includes('/shorts/');

    // Trigger init if navigating to/from video/shorts pages
    if (wasVideoOrShorts || isVideoOrShorts) {
      console.log('Navigating to/from video/shorts page, re-initializing...');
      init();
    }
  }
});

// Observe URL changes by watching the document
urlChangeObserver.observe(document, { subtree: true, childList: true });

// Initial load
console.log('Content script loaded, initializing...');
init();

export default SocialPostGenerator;
