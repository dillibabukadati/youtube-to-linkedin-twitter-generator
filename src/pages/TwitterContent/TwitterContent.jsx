// Twitter content script to auto-populate tweet content from URL parameters
import React from 'react';

const TwitterContentInjector = () => {
  // Function to show toast notification
  const showToast = (message) => {
    // Remove any existing toast
    const existingToast = document.getElementById('twitter-auto-fill-toast');
    if (existingToast) {
      existingToast.remove();
    }

    // Create toast element
    const toast = document.createElement('div');
    toast.id = 'twitter-auto-fill-toast';
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #1d9bf0 0%, #1a8cd8 100%);
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
      font-size: 14px;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(29, 155, 240, 0.3), 0 0 20px rgba(29, 155, 240, 0.4);
      z-index: 10000;
      animation: slideInFromRight 0.3s ease-out, glowPulse 3s ease-in-out;
      max-width: 300px;
      word-wrap: break-word;
    `;

    // Add animation keyframes
    if (!document.getElementById('toast-animations')) {
      const style = document.createElement('style');
      style.id = 'toast-animations';
      style.textContent = `
        @keyframes slideInFromRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes slideOutToRight {
          from {
            transform: translateX(0);
            opacity: 1;
          }
          to {
            transform: translateX(100%);
            opacity: 0;
          }
        }
        @keyframes glowPulse {
          0% {
            box-shadow: 0 4px 12px rgba(29, 155, 240, 0.3), 0 0 20px rgba(29, 155, 240, 0.4);
          }
          25% {
            box-shadow: 0 4px 16px rgba(29, 155, 240, 0.5), 0 0 30px rgba(29, 155, 240, 0.6), 0 0 40px rgba(29, 155, 240, 0.3);
          }
          50% {
            box-shadow: 0 4px 20px rgba(29, 155, 240, 0.6), 0 0 40px rgba(29, 155, 240, 0.7), 0 0 60px rgba(29, 155, 240, 0.4);
          }
          75% {
            box-shadow: 0 4px 16px rgba(29, 155, 240, 0.5), 0 0 30px rgba(29, 155, 240, 0.6), 0 0 40px rgba(29, 155, 240, 0.3);
          }
          100% {
            box-shadow: 0 4px 12px rgba(29, 155, 240, 0.3), 0 0 20px rgba(29, 155, 240, 0.4);
          }
        }
      `;
      document.head.appendChild(style);
    }

    toast.textContent = message;
    document.body.appendChild(toast);

    // Auto-hide after 4 seconds
    setTimeout(() => {
      if (toast && toast.parentNode) {
        toast.style.animation = 'slideOutToRight 0.3s ease-out';
        setTimeout(() => {
          if (toast && toast.parentNode) {
            toast.remove();
          }
        }, 300);
      }
    }, 4000);
  };

  // Function to populate Twitter textarea
  const populateTwitterContent = (content, isThread = false) => {
    // Wait for Twitter to load
    const maxAttempts = 50;
    let attempts = 0;

    const tryPopulate = () => {
      attempts++;

      // Try multiple selectors for the Twitter compose textarea
      const selectors = [
        '[data-testid="tweetTextarea_0"]',
        '.public-DraftEditor-content[contenteditable="true"]',
        '[role="textbox"][aria-label*="Post"]',
        '[role="textbox"][aria-label*="What\'s happening"]',
        '.notranslate.public-DraftEditor-content',
        '[data-testid="tweetTextarea_0RichTextInputContainer"] .public-DraftEditor-content'
      ];

      let textArea = null;
      for (const selector of selectors) {
        textArea = document.querySelector(selector);
        if (textArea) {
          console.log(`Found Twitter textarea with selector: ${selector}`);
          break;
        }
      }

      if (textArea) {
        try {
          let contentToInsert = content;
          
          // Handle thread content
          if (isThread && content.includes('--- THREAD BREAK ---')) {
            const threadTweets = content.split('\n\n--- THREAD BREAK ---\n\n');
            contentToInsert = threadTweets[0]; // Start with first tweet
            
            // Show thread instructions
            setTimeout(() => {
              showToast(`📝 Thread created! ${threadTweets.length} tweets ready. Post the first one, then continue the thread.`);
              
              // Store remaining tweets for user reference
              if (threadTweets.length > 1) {
                console.log('Remaining thread tweets:', threadTweets.slice(1));
                
                // Create a simple modal or notification with remaining tweets
                setTimeout(() => {
                  const threadModal = document.createElement('div');
                  threadModal.style.cssText = `
                    position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
                    background: white; padding: 20px; border-radius: 12px;
                    box-shadow: 0 8px 32px rgba(0,0,0,0.3); z-index: 10001;
                    max-width: 500px; max-height: 400px; overflow-y: auto;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                  `;
                  
                  threadModal.innerHTML = `
                    <div style="margin-bottom: 16px; font-weight: 600; color: #1d9bf0;">🧵 Thread Preview (${threadTweets.length} tweets)</div>
                    ${threadTweets.map((tweet, i) => `
                      <div style="margin-bottom: 12px; padding: 12px; background: #f7f9fa; border-radius: 8px; border-left: 3px solid #1d9bf0;">
                        <div style="font-size: 12px; color: #657786; margin-bottom: 4px;">Tweet ${i + 1}/${threadTweets.length}</div>
                        <div style="font-size: 14px; line-height: 1.4;">${tweet.replace(/\n/g, '<br>')}</div>
                      </div>
                    `).join('')}
                    <button onclick="this.parentElement.remove()" style="
                      background: #1d9bf0; color: white; border: none; padding: 8px 16px;
                      border-radius: 6px; cursor: pointer; font-weight: 600;
                    ">Got it!</button>
                  `;
                  
                  document.body.appendChild(threadModal);
                  
                  // Auto-remove after 30 seconds
                  setTimeout(() => {
                    if (threadModal.parentElement) {
                      threadModal.remove();
                    }
                  }, 30000);
                }, 2000);
              }
            }, 1000);
          }
          
          // Clear existing content first
          textArea.innerHTML = '';

          // For Draft.js editor, we need to simulate typing
          textArea.focus();

          // Method 1: Try using execCommand
          if (document.execCommand) {
            document.execCommand('insertText', false, contentToInsert);
          } else {
            // Method 2: Direct innerHTML manipulation for Draft.js
            const lines = contentToInsert.split('\n');
            const htmlContent = lines.map(line => {
              if (line.trim() === '') {
                return '<div class="" data-block="true" data-editor="7th4f" data-offset-key="aeg50-0-0"><div data-offset-key="aeg50-0-0" class="public-DraftStyleDefault-block public-DraftStyleDefault-ltr"><span data-offset-key="aeg50-0-0"><br data-text="true"></span></div></div>';
              } else {
                return `<div class="" data-block="true" data-editor="7th4f" data-offset-key="aeg50-0-0"><div data-offset-key="aeg50-0-0" class="public-DraftStyleDefault-block public-DraftStyleDefault-ltr"><span data-offset-key="aeg50-0-0">${line}</span></div></div>`;
              }
            }).join('');

            textArea.innerHTML = `<div data-contents="true">${htmlContent}</div>`;
          }

          // Trigger input events to notify Twitter's React components
          const inputEvent = new Event('input', { bubbles: true });
          const changeEvent = new Event('change', { bubbles: true });
          textArea.dispatchEvent(inputEvent);
          textArea.dispatchEvent(changeEvent);

          // Also try triggering on parent containers
          const container = textArea.closest('[data-testid="tweetTextarea_0RichTextInputContainer"]');
          if (container) {
            container.dispatchEvent(inputEvent);
            container.dispatchEvent(changeEvent);
          }

          console.log('Successfully populated Twitter content');
          
          if (isThread && content.includes('--- THREAD BREAK ---')) {
            showToast('🧵 First tweet of thread auto-filled! Check the thread preview.');
          } else {
            showToast('✨ Content auto-filled! Ready to post on Twitter.');
          }

          // Remove the content parameter from URL to clean up
          const url = new URL(window.location.href);
          url.searchParams.delete('content');
          url.searchParams.delete('isThread');
          window.history.replaceState({}, document.title, url.toString());

          return true;
        } catch (error) {
          console.error('Error populating Twitter content:', error);
        }
      }

      // Retry if not found and haven't exceeded max attempts
      if (attempts < maxAttempts) {
        setTimeout(tryPopulate, 200);
      } else {
        console.log('Could not find Twitter textarea after maximum attempts');
        showToast('⚠️ Could not auto-fill content. Please paste manually.');
      }
    };

    // Start trying to populate
    tryPopulate();
  };

  // Check for content parameter in URL
  const checkForContent = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const content = urlParams.get('content');
    const isThread = urlParams.get('isThread') === 'true';

    if (content) {
      console.log('Found content parameter, populating Twitter:', content);
      console.log('Is thread:', isThread);
      populateTwitterContent(decodeURIComponent(content), isThread);
    }
  };

  // Initialize when component mounts
  React.useEffect(() => {
    // Check immediately
    checkForContent();

    // Also check when URL changes (for SPA navigation)
    const handleUrlChange = () => {
      setTimeout(checkForContent, 500);
    };

    // Listen for popstate events
    window.addEventListener('popstate', handleUrlChange);

    // Listen for pushstate/replacestate (Twitter SPA navigation)
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function(...args) {
      originalPushState.apply(history, args);
      handleUrlChange();
    };

    history.replaceState = function(...args) {
      originalReplaceState.apply(history, args);
      handleUrlChange();
    };

    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      history.pushState = originalPushState;
      history.replaceState = originalReplaceState;
    };
  }, []);

  // This component doesn't render anything visible
  return null;
};

// Initialize the Twitter content injector
const initTwitterContentInjector = () => {
  // Only run on Twitter/X domain
  if (window.location.hostname === 'x.com' || window.location.hostname === 'twitter.com') {
    
    // Create a container for the React component
    const container = document.createElement('div');
    container.id = 'twitter-content-injector';
    container.style.display = 'none';
    document.body.appendChild(container);

    // Import React and ReactDOM dynamically if needed
    if (typeof React !== 'undefined' && typeof ReactDOM !== 'undefined') {
      ReactDOM.render(<TwitterContentInjector />, container);
    } else {
      // Fallback: run the logic directly without React
      const checkForContent = () => {
        const urlParams = new URLSearchParams(window.location.search);
        const content = urlParams.get('content');

        if (content) {
          console.log('Found content parameter (fallback), populating Twitter:', content);

          const showToast = (message) => {
            const existingToast = document.getElementById('twitter-auto-fill-toast');
            if (existingToast) existingToast.remove();

            const toast = document.createElement('div');
            toast.id = 'twitter-auto-fill-toast';
            toast.style.cssText = `
              position: fixed; top: 20px; right: 20px;
              background: linear-gradient(135deg, #1d9bf0 0%, #1a8cd8 100%);
              color: white; padding: 12px 20px; border-radius: 8px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
              font-size: 14px; font-weight: 600;
              box-shadow: 0 4px 12px rgba(29, 155, 240, 0.3), 0 0 20px rgba(29, 155, 240, 0.4);
              z-index: 10000; max-width: 300px;
              animation: slideInFromRight 0.3s ease-out, glowPulse 3s ease-in-out;
            `;
            
            // Add animation keyframes if not already present
            if (!document.getElementById('toast-animations-fallback')) {
              const style = document.createElement('style');
              style.id = 'toast-animations-fallback';
              style.textContent = `
                @keyframes slideInFromRight {
                  from { transform: translateX(100%); opacity: 0; }
                  to { transform: translateX(0); opacity: 1; }
                }
                @keyframes glowPulse {
                  0% { box-shadow: 0 4px 12px rgba(29, 155, 240, 0.3), 0 0 20px rgba(29, 155, 240, 0.4); }
                  25% { box-shadow: 0 4px 16px rgba(29, 155, 240, 0.5), 0 0 30px rgba(29, 155, 240, 0.6), 0 0 40px rgba(29, 155, 240, 0.3); }
                  50% { box-shadow: 0 4px 20px rgba(29, 155, 240, 0.6), 0 0 40px rgba(29, 155, 240, 0.7), 0 0 60px rgba(29, 155, 240, 0.4); }
                  75% { box-shadow: 0 4px 16px rgba(29, 155, 240, 0.5), 0 0 30px rgba(29, 155, 240, 0.6), 0 0 40px rgba(29, 155, 240, 0.3); }
                  100% { box-shadow: 0 4px 12px rgba(29, 155, 240, 0.3), 0 0 20px rgba(29, 155, 240, 0.4); }
                }
              `;
              document.head.appendChild(style);
            }
            
            toast.textContent = message;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 4000);
          };

          const populateContent = (content) => {
            const maxAttempts = 50;
            let attempts = 0;

            const tryPopulate = () => {
              attempts++;
              const selectors = [
                '[data-testid="tweetTextarea_0"]',
                '.public-DraftEditor-content[contenteditable="true"]',
                '[role="textbox"][aria-label*="Post"]'
              ];

              let textArea = null;
              for (const selector of selectors) {
                textArea = document.querySelector(selector);
                if (textArea) break;
              }

              if (textArea) {
                try {
                  textArea.focus();
                  if (document.execCommand) {
                    document.execCommand('insertText', false, content);
                  } else {
                    textArea.textContent = content;
                  }

                  const inputEvent = new Event('input', { bubbles: true });
                  textArea.dispatchEvent(inputEvent);

                  showToast('✨ Content auto-filled! Ready to post on Twitter.');

                  const url = new URL(window.location.href);
                  url.searchParams.delete('content');
                  window.history.replaceState({}, document.title, url.toString());

                  return true;
                } catch (error) {
                  console.error('Error populating content:', error);
                }
              }

              if (attempts < maxAttempts) {
                setTimeout(tryPopulate, 200);
              } else {
                showToast('⚠️ Could not auto-fill content. Please paste manually.');
              }
            };

            tryPopulate();
          };

          populateContent(decodeURIComponent(content));
        }
      };

      // Check immediately and on URL changes
      checkForContent();
      window.addEventListener('popstate', () => setTimeout(checkForContent, 500));
    }
  }
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTwitterContentInjector);
} else {
  initTwitterContentInjector();
}

export default TwitterContentInjector;
