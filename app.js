import { joinRoom } from 'https://cdn.jsdelivr.net/npm/trystero@0.19.3/+esm';

// Application state
const state = {
    room: null,
    peers: new Set(),
    player: null,
    currentVideoId: null,
    isSyncing: false,
    isHost: false
};

// Initialize room from URL or create new one
function initRoom() {
    const urlParams = new URLSearchParams(window.location.search);
    let roomId = urlParams.get('room');
    
    if (!roomId) {
        // Generate a random room ID
        roomId = Math.random().toString(36).substring(2, 10);
        state.isHost = true;
        
        // Update URL without page reload
        const newUrl = `${window.location.pathname}?room=${roomId}`;
        window.history.pushState({}, '', newUrl);
    }
    
    // Display room name
    document.getElementById('roomName').textContent = `Room: ${roomId}`;
    
    // Initialize Trystero room
    const config = { appId: 'p2p-youtube-sync' };
    state.room = joinRoom(config, roomId);
    
    setupPeerListeners();
    
    return roomId;
}

// Setup peer connection listeners
function setupPeerListeners() {
    // Track peer connections
    state.room.onPeerJoin(peerId => {
        console.log('Peer joined:', peerId);
        state.peers.add(peerId);
        updatePeerCount();
        
        // If we have a video loaded, send it to the new peer
        if (state.currentVideoId && state.player) {
            const currentTime = state.player.getCurrentTime();
            const playerState = state.player.getPlayerState();
            
            sendToPeers('videoLoad', {
                videoId: state.currentVideoId,
                time: currentTime,
                state: playerState
            });
        }
    });
    
    state.room.onPeerLeave(peerId => {
        console.log('Peer left:', peerId);
        state.peers.delete(peerId);
        updatePeerCount();
    });
    
    // Setup message handlers
    const [sendVideoLoad, receiveVideoLoad] = state.room.makeAction('videoLoad');
    const [sendPlay, receivePlay] = state.room.makeAction('play');
    const [sendPause, receivePause] = state.room.makeAction('pause');
    const [sendSeek, receiveSeek] = state.room.makeAction('seek');
    
    // Store send functions
    state.sendVideoLoad = sendVideoLoad;
    state.sendPlay = sendPlay;
    state.sendPause = sendPause;
    state.sendSeek = sendSeek;
    
    // Receive video load
    receiveVideoLoad(({ videoId, time, state: playerState }, peerId) => {
        console.log('Received videoLoad from', peerId, videoId);
        if (videoId !== state.currentVideoId) {
            loadVideo(videoId, time, playerState, true);
        }
    });
    
    // Receive play command
    receivePlay((data, peerId) => {
        console.log('Received play from', peerId);
        if (state.player && !state.isSyncing) {
            state.isSyncing = true;
            state.player.playVideo();
            setTimeout(() => { state.isSyncing = false; }, 100);
        }
    });
    
    // Receive pause command
    receivePause((data, peerId) => {
        console.log('Received pause from', peerId);
        if (state.player && !state.isSyncing) {
            state.isSyncing = true;
            state.player.pauseVideo();
            setTimeout(() => { state.isSyncing = false; }, 100);
        }
    });
    
    // Receive seek command
    receiveSeek(({ time }, peerId) => {
        console.log('Received seek from', peerId, time);
        if (state.player && !state.isSyncing) {
            state.isSyncing = true;
            state.player.seekTo(time, true);
            setTimeout(() => { state.isSyncing = false; }, 100);
        }
    });
}

// Send message to all peers
function sendToPeers(action, data) {
    if (!state.room) return;
    
    switch(action) {
        case 'videoLoad':
            state.sendVideoLoad?.(data);
            break;
        case 'play':
            state.sendPlay?.(data);
            break;
        case 'pause':
            state.sendPause?.(data);
            break;
        case 'seek':
            state.sendSeek?.(data);
            break;
    }
}

// Update peer count display
function updatePeerCount() {
    document.getElementById('peerCount').textContent = `Peers: ${state.peers.size}`;
}

// Extract YouTube video ID from URL
function extractVideoId(input) {
    // Already a video ID (11 characters)
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
        return input;
    }
    
    // YouTube URL patterns
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
        /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/
    ];
    
    for (const pattern of patterns) {
        const match = input.match(pattern);
        if (match) return match[1];
    }
    
    return null;
}

// Load YouTube video
function loadVideo(videoId, startTime = 0, playerState = null, isRemote = false) {
    console.log('Loading video:', videoId, 'at', startTime);
    state.currentVideoId = videoId;
    
    // Hide dropzone
    document.getElementById('dropzone').classList.add('hidden');
    
    if (state.player) {
        // Player exists, just load new video
        state.player.loadVideoById({
            videoId: videoId,
            startSeconds: startTime
        });
        
        // Apply player state if provided
        if (playerState !== null) {
            setTimeout(() => {
                if (playerState === 1) { // Playing
                    state.player.playVideo();
                } else if (playerState === 2) { // Paused
                    state.player.pauseVideo();
                }
            }, 500);
        }
    } else {
        // Create player
        state.player = new YT.Player('player', {
            height: '100%',
            width: '100%',
            videoId: videoId,
            playerVars: {
                autoplay: 0,
                controls: 1,
                modestbranding: 1,
                rel: 0,
                fs: 1
            },
            events: {
                onReady: (event) => {
                    console.log('Player ready');
                    if (startTime > 0) {
                        event.target.seekTo(startTime, true);
                    }
                    if (playerState === 1) {
                        event.target.playVideo();
                    }
                },
                onStateChange: handlePlayerStateChange
            }
        });
    }
    
    // Broadcast to peers if this is a local action
    if (!isRemote) {
        sendToPeers('videoLoad', {
            videoId: videoId,
            time: startTime,
            state: playerState || 2 // Default to paused
        });
    }
}

// Handle YouTube player state changes
let lastSeekTime = 0;
function handlePlayerStateChange(event) {
    if (state.isSyncing) return;
    
    const playerState = event.data;
    
    // YT.PlayerState.PLAYING = 1
    if (playerState === 1) {
        sendToPeers('play', {});
    }
    // YT.PlayerState.PAUSED = 2
    else if (playerState === 2) {
        sendToPeers('pause', {});
    }
}

// Track seeking
let seekCheckInterval = null;
function startSeekTracking() {
    if (seekCheckInterval) return;
    
    seekCheckInterval = setInterval(() => {
        if (!state.player || state.isSyncing) return;
        
        const currentTime = state.player.getCurrentTime();
        
        // Check if there was a significant jump (> 2 seconds)
        if (Math.abs(currentTime - lastSeekTime) > 2) {
            sendToPeers('seek', { time: currentTime });
        }
        
        lastSeekTime = currentTime;
    }, 500);
}

// Setup UI event listeners
function setupUI() {
    const videoInput = document.getElementById('videoInput');
    
    // Handle video input
    videoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const input = videoInput.value.trim();
            if (input) {
                const videoId = extractVideoId(input);
                if (videoId) {
                    loadVideo(videoId);
                    videoInput.value = '';
                } else {
                    alert('Invalid YouTube URL or video ID');
                }
            }
        }
    });
    
    // Handle drag and drop
    const body = document.body;
    
    body.addEventListener('dragover', (e) => {
        e.preventDefault();
        body.classList.add('dragging');
    });
    
    body.addEventListener('dragleave', (e) => {
        if (e.target === body) {
            body.classList.remove('dragging');
        }
    });
    
    body.addEventListener('drop', (e) => {
        e.preventDefault();
        body.classList.remove('dragging');
        
        // Get dragged data (text)
        const data = e.dataTransfer.getData('text');
        if (data) {
            const videoId = extractVideoId(data);
            if (videoId) {
                loadVideo(videoId);
            } else {
                alert('Invalid YouTube URL or video ID');
            }
        }
    });
}

// Initialize app when YouTube API is ready
window.onYouTubeIframeAPIReady = function() {
    console.log('YouTube API ready');
    initRoom();
    setupUI();
    startSeekTracking();
};

// Fallback: if YouTube API is already loaded
if (window.YT && window.YT.Player) {
    window.onYouTubeIframeAPIReady();
}
