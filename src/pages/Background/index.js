// Background script for YouTube to Social Posts extension
// Handles API calls to avoid CORS issues

// Transcript cache using chrome.storage.local for persistence
const CACHE_PREFIX = 'transcript_cache_';
const CACHE_EXPIRY_DAYS = 7; // Cache expires after 7 days

// Generate random user ID for NoteGPT API
const generateRandomUserId = () => {
  return Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
};

// Get cached transcript
const getCachedTranscript = async (videoId) => {
  try {
    const cacheKey = `${CACHE_PREFIX}${videoId}`;
    const result = await chrome.storage.local.get(cacheKey);

    if (result[cacheKey]) {
      const { transcript, timestamp } = result[cacheKey];
      const cacheAge = Date.now() - timestamp;
      const maxAge = CACHE_EXPIRY_DAYS * 24 * 60 * 60 * 1000; // Convert days to milliseconds

      if (cacheAge < maxAge) {
        console.log('Background: Found cached transcript for video:', videoId);
        return transcript;
      } else {
        console.log(
          'Background: Cached transcript expired for video:',
          videoId
        );
        // Remove expired cache
        await chrome.storage.local.remove(cacheKey);
      }
    }
  } catch (error) {
    console.error('Background: Error reading cache:', error);
  }
  return null;
};

// Save transcript to cache
const cacheTranscript = async (videoId, transcript) => {
  try {
    const cacheKey = `${CACHE_PREFIX}${videoId}`;
    await chrome.storage.local.set({
      [cacheKey]: {
        transcript,
        timestamp: Date.now(),
      },
    });
    console.log('Background: Cached transcript for video:', videoId);
  } catch (error) {
    console.error('Background: Error saving to cache:', error);
  }
};

// Fetch transcript from NoteGPT API
const fetchTranscript = async (videoId) => {
  // Check cache first
  const cachedTranscript = await getCachedTranscript(videoId);
  if (cachedTranscript) {
    return { success: true, transcript: cachedTranscript, fromCache: true };
  }

  try {
    console.log('Background: Fetching transcript from API for video:', videoId);
    const anonymousUserId = generateRandomUserId();

    const url = `https://notegpt.io/api/v2/video-transcript?platform=youtube&video_id=${videoId}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
        Cookie: `anonymous_user_id=${anonymousUserId}; is_first_visit=true`,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Background: NoteGPT API response:', data);

    if (data.code === 100000 && data.data?.transcripts) {
      const transcripts = data.data.transcripts;
      let transcriptText = '';

      if (transcripts.en_auto?.custom?.length > 0) {
        transcriptText = transcripts.en_auto.custom
          .map((item) => item.text)
          .join(' ');
      } else if (transcripts.en_auto?.auto?.length > 0) {
        transcriptText = transcripts.en_auto.auto
          .map((item) => item.text)
          .join(' ');
      } else if (transcripts.en_auto?.default?.length > 0) {
        transcriptText = transcripts.en_auto.default
          .map((item) => item.text)
          .join(' ');
      }

      if (transcriptText) {
        const cleanTranscript = transcriptText
          .replace(/\[.*?\]/g, '')
          .replace(/>> /g, '')
          .replace(/\s+/g, ' ')
          .trim();

        // Cache the transcript for future use
        await cacheTranscript(videoId, cleanTranscript);

        return { success: true, transcript: cleanTranscript, fromCache: false };
      }
    }

    return { success: false, error: 'No transcript found' };
  } catch (error) {
    console.error('Background: Error fetching transcript:', error);
    return { success: false, error: error.message };
  }
};

// Generate social media post content using AI API
const generatePost = async (platform, videoInfo, settings = {}) => {
  try {
    console.log('Background: Generating post for platform:', platform);
    console.log('Background: Settings:', settings);

    const {
      title = 'Untitled',
      channelName = 'Unknown',
      transcript = '',
      videoId = '',
    } = videoInfo;

    const {
      style = 'professional',
      length = 'medium',
      addVideoLink = false,
      customInstructions = '',
      twitterStyle = 'single',
    } = settings;

    console.log('Background: Style:', style);
    console.log('Background: Length:', length);
    console.log('Background: Add Video Link:', addVideoLink);
    console.log('Background: Custom Instructions:', customInstructions);
    console.log('Background: Twitter Style:', twitterStyle);

    // Define style guidelines
    const styleGuidelines = {
      professional:
        'Use a professional, polished tone with industry-standard language. Authoritative and credible.',
      casual:
        'Use a casual, friendly tone as if talking to a close colleague over coffee. Relaxed and conversational.',
      storytelling:
        'Use powerful storytelling techniques with vivid narrative flow, personal anecdotes, and emotional hooks. Make readers feel invested.',
      educational:
        'Use an educational, informative tone with crystal-clear explanations, examples, and actionable takeaways. Teach like a master.',
      funny:
        'Go ALL IN on humor. Use witty observations, clever puns, sarcasm, and unexpected twists. Make people laugh out loud. Be bold and hilarious.',
      controversial:
        "BE EXTREMELY CONTROVERSIAL. Challenge EVERYTHING. Call out industry BS directly. Take the most provocative stance possible. Say what everyone is thinking but afraid to say. Use strong language. Question popular opinions aggressively. Make bold claims that will get people arguing in the comments. Don't hold back. Be brutally honest. Trigger debate. Make people uncomfortable with the truth.",
    };

    // Define length specifications
    const lengthSpecs = {
      tiny: '40-60 words, ultra-concise, one powerful idea',
      short: '80-120 words, concise and punchy',
      medium: '150-200 words, balanced detail',
      long: '250-300 words, comprehensive coverage',
    };

    // Construct video link if needed
    const videoLink =
      addVideoLink && videoId
        ? `\n\nWatch: https://www.youtube.com/watch?v=${videoId}`
        : '';

    // Construct AI prompt based on platform
    let prompt = '';

    if (platform === 'linkedin') {
      prompt = `Write a LinkedIn post that feels short, raw, and human—like a developer casually sharing their own experience.
      Repurpose insights from the video as if they are my own reflections (never mention YouTube or the video unless explicitly adding a link).

      Video metadata:
      Title: "${title}"
      ${
        transcript
          ? `Transcript excerpt (first 2000 chars): ${transcript.substring(
              0,
              2000
            )}`
          : ''
      }

      Style: ${styleGuidelines[style] || style}
      Length: ${lengthSpecs[length] || length}

      Guidelines:
      - Start with a punchy hook or bold confession that makes people stop scrolling.
      - Keep sentences short and conversational.
      - Share ONE clear pain point, ONE aha-moment, and ONE takeaway. No over-explaining.
      - Use natural phrasing with some imperfection—rhetorical questions, unfinished thoughts, casual asides.
      - If using an example, make it concrete and dev-specific.
      - Use emojis sparingly (0–1), and only if they feel natural.
      - End with a thought-provoking question that invites peers to share their own stories.
      - Add 3–5 specific, relevant hashtags.
      - Most important: it should feel like something a real person would post quickly, not like AI-generated content.
      ${
        customInstructions ? `\nCustom Instructions: ${customInstructions}` : ''
      }
      ${
        videoLink
          ? `\nIMPORTANT: Add this video link at the end: ${videoLink}`
          : ''
      }`;
    } else if (platform === 'twitter') {
      if (twitterStyle === 'single') {
        // Single tweet format
        prompt = `Create a single, engaging tweet about this video.

Title: "${title}"
Channel: ${channelName}
${transcript ? `Transcript excerpt: ${transcript.substring(0, 2000)}` : ''}

Style: ${styleGuidelines[style] || style}
Length: ${lengthSpecs[length] || length} (MUST fit in 280 characters or less)

Requirements:
- SINGLE TWEET ONLY (no thread, no 1/2, 1/3, etc.)
- Maximum 280 characters
- Punchy and attention-grabbing
- Include 1-2 key insights
- Include relevant hashtags (max 2-3)
- Use 1-2 emojis if appropriate
- Make it shareable and engaging
${customInstructions ? `\nCustom Instructions: ${customInstructions}` : ''}
${videoLink ? `\nIMPORTANT: Include this link: ${videoLink}` : ''}`;
      } else {
        // Thread format
        prompt = `Create an engaging Twitter thread about this video.

Title: "${title}"
Channel: ${channelName}
${transcript ? `Transcript excerpt: ${transcript.substring(0, 2000)}` : ''}

Style: ${styleGuidelines[style] || style}
Length: ${lengthSpecs[length] || length} (split across 4 tweets)

Requirements:
- Create a 4-tweet thread format (label as 1/4, 2/4, 3/4, 4/4)
- Engaging and concise
- Include key insights
- Add a call-to-action in the last tweet
- Include relevant hashtags
- Use appropriate emojis
- Make it shareable and engaging for Twitter audience
${customInstructions ? `\nCustom Instructions: ${customInstructions}` : ''}
${
  videoLink
    ? `\nIMPORTANT: Add this video link in the last tweet: ${videoLink}`
    : ''
}`;
      }
    }

    console.log('Background: Calling AI API with prompt...');
    console.log('Background: Final prompt:', prompt);

    // Call AI generation API
    const response = await fetch(
      'https://tools.originality.ai/tool-ai-quote-generator/backend/generate.php',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      }
    );

    if (!response.ok) {
      throw new Error(`API error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Background: AI API response:', data);

    if (data.output) {
      return {
        success: true,
        content: data.output,
      };
    } else {
      throw new Error('No output from AI API');
    }
  } catch (error) {
    console.error('Background: Error generating post:', error);

    // Fallback to template if API fails
    const { title = 'Untitled', channelName = 'Unknown' } = videoInfo;
    const fallbackContent =
      platform === 'linkedin'
        ? `🚀 Just watched an amazing video: "${title}" by ${channelName}

Key takeaways:
• Innovative insights that challenge conventional thinking
• Practical strategies you can implement today
• Real-world examples that demonstrate impact

This content perfectly illustrates why continuous learning is essential in today's fast-paced world.

What's your biggest takeaway from recent content you've consumed?

#Innovation #Learning #Growth #ContentCreation #YouTube`
        : `🧵 Thread: Just watched "${title}" by ${channelName}

1/4 The key insight that stood out: Innovation happens when we challenge our assumptions and think differently about problems.

2/4 Three actionable strategies mentioned:
→ Question everything
→ Test small experiments
→ Learn from failures

3/4 This reminds me why I love consuming educational content - there's always something new to discover and apply.

4/4 What's the best piece of advice you've gotten from YouTube recently? Drop it below 👇

#Learning #Innovation #YouTube #ContentCreation`;

    return {
      success: true,
      content: fallbackContent,
      fallback: true,
      error: error.message,
    };
  }
};

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background: Received message:', request);

  if (request.action === 'fetchTranscript') {
    // Handle async response
    fetchTranscript(request.videoId).then((result) => {
      console.log('Background: Sending transcript result:', result);
      sendResponse(result);
    });

    // Return true to indicate we'll send a response asynchronously
    return true;
  }

  if (request.action === 'generatePost') {
    // Handle async response
    generatePost(request.platform, request.videoInfo, request.settings).then(
      (result) => {
        console.log('Background: Sending generated post:', result);
        sendResponse(result);
      }
    );

    // Return true to indicate we'll send a response asynchronously
    return true;
  }
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log(' YouTube to SoYouTube to LinkedIn & Twitter Post Generator extension installed successfully');
  }
});

