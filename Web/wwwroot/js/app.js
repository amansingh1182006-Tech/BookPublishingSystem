
const { useState, useEffect, useCallback, useMemo, useRef } = React;

// ============================================================================
// ULTRA-SMOOTH 60FPS PHYSICS SCROLL & 3D ENGINE (BROWSER-INDEPENDENT)
// ============================================================================
window.smoothScrollToY = function (targetY, duration = 750) {
    const startY = window.pageYOffset || document.documentElement.scrollTop || 0;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) return;

    let startTime = null;

    // Ease-in-out cubic curve (silky acceleration & deceleration)
    const easeInOutCubic = (t) => t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;

    function animationStep(currentTime) {
        if (!startTime) startTime = currentTime;
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);

        window.scrollTo(0, startY + distance * eased);

        if (elapsed < duration) {
            requestAnimationFrame(animationStep);
        }
    }

    requestAnimationFrame(animationStep);
};

(function injectSmoothAnd3DEngine() {
    if (document.getElementById('bjain-3d-smooth-styles')) return;
    const style = document.createElement('style');
    style.id = 'bjain-3d-smooth-styles';
    style.innerHTML = `
        html {
            scroll-padding-top: 88px;
        }
        body {
            -webkit-font-smoothing: antialiased;
            overscroll-behavior-y: none;
        }
        /* 3D Perspective & Realistic Hardcover Book Model */
        .perspective-1200 {
            perspective: 1200px;
        }
        .book-3d-stage {
            transform-style: preserve-3d;
            transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
            will-change: transform;
        }
        .book-3d-spine {
            position: absolute;
            top: 2px;
            bottom: 2px;
            left: -14px;
            width: 16px;
            background: linear-gradient(90deg, #06101e 0%, #1e3a5f 50%, #0d233a 100%);
            transform: rotateY(-80deg);
            transform-origin: right center;
            border-radius: 3px 0 0 3px;
            box-shadow: inset 0 0 6px rgba(0,0,0,0.8);
        }
        .book-3d-pages {
            position: absolute;
            top: 4px;
            bottom: 4px;
            right: -10px;
            width: 12px;
            background: repeating-linear-gradient(
                90deg,
                #f8fafc 0px,
                #e2e8f0 1px,
                #ffffff 2px
            );
            transform: rotateY(75deg);
            transform-origin: left center;
            border-radius: 0 2px 2px 0;
            box-shadow: 2px 0 8px rgba(0,0,0,0.35);
        }
        @keyframes float3dSlow {
            0%, 100% { transform: translateY(0px) rotateY(-12deg) rotateX(4deg); }
            50% { transform: translateY(-10px) rotateY(-6deg) rotateX(2deg); }
        }
        .animate-book-3d-float {
            animation: float3dSlow 5s ease-in-out infinite;
        }
        .card-3d-hover {
            transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease;
            transform-style: preserve-3d;
            will-change: transform;
        }
        .card-3d-hover:hover {
            transform: translateY(-8px) rotateX(2deg) rotateY(-2deg);
            box-shadow: 0 22px 40px -12px rgba(11, 19, 37, 0.22);
        }

        /* ================================================================
           UNIQUE 3D HERO BANNER CAROUSEL & DEPTH ENGINE (10 BANNERS)
           ================================================================ */
        .hero-3d-stage {
            perspective: 1600px;
            transform-style: preserve-3d;
        }
        .hero-banner-3d-card {
            transform-style: preserve-3d;
            transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
            will-change: transform, opacity;
        }
        .hero-3d-layer-back {
            transform: translateZ(-35px) scale(0.96);
        }
        .hero-3d-layer-mid {
            transform: translateZ(18px);
        }
        .hero-3d-layer-front {
            transform: translateZ(42px);
        }
        @keyframes bannerProgressFill {
            from { width: 0%; }
            to { width: 100%; }
        }
        .banner-progress-bar {
            animation: bannerProgressFill 4.5s linear forwards;
        }
        .banner-progress-paused {
            animation-play-state: paused !important;
        }
        /* ================================================================
           FULL-BLEED 3D SCENE BACKGROUND + 10 AUTO-SCROLLING BANNERS
           ================================================================ */
        .hero-3d-stage {
            perspective: 1700px;
            transform-style: preserve-3d;
        }
        .hero-bg-scene-layer {
            transform-style: preserve-3d;
            transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.8s ease;
            will-change: transform, opacity;
        }
        .hero-banner-3d-card {
            transform-style: preserve-3d;
            transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
            will-change: transform, opacity;
        }
        .hero-3d-layer-back {
            transform: translateZ(-45px) scale(1.04);
        }
        .hero-3d-layer-mid {
            transform: translateZ(20px);
        }
        .hero-3d-layer-front {
            transform: translateZ(48px);
        }
        @keyframes bannerProgressFill {
            from { width: 0%; }
            to { width: 100%; }
        }
        .banner-progress-bar {
            animation: bannerProgressFill 4.5s linear forwards;
        }
        .banner-progress-paused {
            animation-play-state: paused !important;
        }
    `;
    document.head.appendChild(style);
})();

// ============================================================================
// 1. INDUSTRY-STANDARD API CLIENT & GLOBAL FETCH INTERCEPTOR (LOCAL + SERVER)
// ============================================================================
(function () {
    const originalFetch = window.fetch;
    const apiCache = new Map();
    const inFlightRequests = new Map();
    const CACHE_TTL_MS = 60 * 1000; // 1 minute smart cache for GET master APIs

    // Auto-detect base URL (works on localhost, IP:Port, or IIS virtual directory)
    const getBaseUrl = () => {
        if (window.__APP_BASE_URL__) return window.__APP_BASE_URL__.replace(/\/$/, '');
        return window.location.origin;
    };

    const resolveApiUrl = (inputUrl) => {
        if (typeof inputUrl !== 'string') return inputUrl;
        if (/^https?:\/\//i.test(inputUrl)) return inputUrl;
        const cleanPath = inputUrl.startsWith('/') ? inputUrl : `/${inputUrl}`;
        return `${getBaseUrl()}${cleanPath}`;
    };

    // Safe JSON parser to prevent "Unexpected end of JSON input" on 400/405/500
    window.safeJsonParse = async function (response) {
        if (!response) return {};
        const text = await response.text();
        if (!text || !text.trim()) return {};
        try {
            return JSON.parse(text);
        } catch (e) {
            return { message: `Server Error (${response.status}): ${response.statusText || 'Invalid Response'}` };
        }
    };

    // Clear cache on data mutations (POST/PUT/DELETE)
    window.clearApiCache = function (prefix = '') {
        if (!prefix) {
            apiCache.clear();
            return;
        }
        for (const key of apiCache.keys()) {
            if (key.includes(prefix)) apiCache.delete(key);
        }
    };

    window.fetch = async function (resource, init = {}) {
        const url = typeof resource === 'string' ? resolveApiUrl(resource) : resource;
        const method = (init.method || 'GET').toUpperCase();
        const isApiCall = typeof url === 'string' && (url.includes('/api/') || url.includes('/Reader/api/'));

        const headers = new Headers(init.headers || {});
        if (!headers.has('Accept')) {
            headers.set('Accept', 'application/json, text/plain, */*');
        }
        headers.set('X-Requested-With', 'XMLHttpRequest');

        const token = localStorage.getItem('sessionToken');
        if (token && !headers.has('Authorization')) {
            headers.set('Authorization', `Bearer ${token}`);
        }

        const finalInit = {
            ...init,
            method,
            headers,
            credentials: init.credentials || 'include'
        };

        // Fast Cache & Deduplication for GET API requests (excluding binary PDF streams)
        const isBinary = headers.get('Accept')?.includes('application/pdf');
        const cacheKey = `${method}:${url}`;

        if (isApiCall && method === 'GET' && !isBinary && !init.noCache) {
            const cached = apiCache.get(cacheKey);
            if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
                return new Response(cached.body, {
                    status: cached.status,
                    statusText: cached.statusText,
                    headers: cached.headers
                });
            }

            if (inFlightRequests.has(cacheKey)) {
                const sharedRes = await inFlightRequests.get(cacheKey);
                return sharedRes.clone();
            }
        }

        // Invalidate cache automatically on write operations
        if (isApiCall && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
            window.clearApiCache();
        }

        // Timeout controller (25 seconds max so server doesn't hang UI)
        const controller = new AbortController();
        const timeoutMs = isBinary ? 120000 : 25000;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        if (!finalInit.signal) {
            finalInit.signal = controller.signal;
        }

        const fetchPromise = (async () => {
            try {
                const response = await originalFetch(url, finalInit);
                clearTimeout(timeoutId);

                if (response.status === 401 && isApiCall) {
                    const clone = response.clone();
                    try {
                        const data = await window.safeJsonParse(clone);
                        if (data && data.error === "SessionExpired") {
                            alert(data.message || "Your Account is Logged in on Another Device.");
                            localStorage.removeItem('isExplicitLogin');
                            localStorage.removeItem('sessionToken');
                            window.location.reload();
                        }
                    } catch (e) { }
                }

                // Store successful GET JSON responses in fast memory cache
                if (isApiCall && method === 'GET' && response.ok && !isBinary) {
                    const cloneForCache = response.clone();
                    const textBody = await cloneForCache.text();
                    apiCache.set(cacheKey, {
                        body: textBody,
                        status: response.status,
                        statusText: response.statusText,
                        headers: response.headers,
                        timestamp: Date.now()
                    });
                }

                return response;
            } catch (error) {
                clearTimeout(timeoutId);
                if (error.name === 'AbortError') {
                    throw new Error('Server request timed out. Please check network/server load.');
                }
                throw error;
            } finally {
                inFlightRequests.delete(cacheKey);
            }
        })();

        if (isApiCall && method === 'GET' && !isBinary && !init.noCache) {
            inFlightRequests.set(cacheKey, fetchPromise);
        }

        const res = await fetchPromise;
        return isApiCall && method === 'GET' && !isBinary ? res.clone() : res;
    };
})();


function InternalEditAuthorForm({ editingAuthor, onSuccess, onCancel }) {
    const [editAuthorName, setEditAuthorName] = useState(
        editingAuthor ? (editingAuthor.authorName || editingAuthor.AuthorName || editingAuthor.name || '') : ''
    );
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (editingAuthor) {
            setEditAuthorName(editingAuthor.authorName || editingAuthor.AuthorName || editingAuthor.name || '');
        }
    }, [editingAuthor]);

    const handleSaveUpdateAuthor = async (e) => {
        e.preventDefault();
        if (!editAuthorName || !editAuthorName.trim()) return;

        setIsUpdating(true);
        try {
            const authorId = editingAuthor.id || editingAuthor.Id;
            const res = await fetch(`/api/authors/update/${authorId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ authorName: editAuthorName.trim() })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                onSuccess("Author details updated successfully!");
            } else {
                alert(data.message || "Failed to update author.");
            }
        } catch (err) {
            alert("Connection error: " + err.message);
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className="w-full bg-white p-6 rounded-lg shadow-sm border border-slate-200 space-y-6">
            <div className="flex items-center gap-4 border-b pb-3">
                <button
                    type="button"
                    onClick={onCancel}
                    title="Back to Master List"
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer flex items-center justify-center transition shadow-sm">
                    <i className="fa-solid fa-arrow-left"></i>
                </button>
                <h3 className="text-xl font-bold text-[#0d233a] flex items-center gap-2">
                    <i className="fa-solid fa-pen-to-square text-blue-600"></i> Edit Author Master Page
                </h3>
            </div>

            <form onSubmit={handleSaveUpdateAuthor} className="space-y-6 text-xs max-w-2xl">
                <div>
                    <label className="font-bold block mb-1 text-slate-700">Author Full Name *</label>
                    <input
                        type="text"
                        required
                        value={editAuthorName}
                        onChange={e => setEditAuthorName(e.target.value)}
                        placeholder="e.g. Dr. William Boericke"
                        className="w-full border border-gray-300 rounded px-3 py-2.5 font-bold outline-none focus:border-blue-600"
                    />
                </div>

                <div className="flex items-center gap-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-6 py-2.5 rounded text-xs cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isUpdating}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded text-xs shadow cursor-pointer flex items-center gap-2">
                        <i className="fa-solid fa-check"></i>
                        {isUpdating ? 'Updating Author...' : 'Update Author Master'}
                    </button>
                </div>
            </form>
        </div>
    );
}

function SecurePdfViewerModal({ book, user, onClose }) {
    const leftCanvasRef = useRef(null);
    const rightCanvasRef = useRef(null);
    const leftTextLayerRef = useRef(null);
    const rightTextLayerRef = useRef(null);
    const leftStageRef = useRef(null);
    const rightStageRef = useRef(null);
    const flipFrontCanvasRef = useRef(null);
    const flipBackCanvasRef = useRef(null);
    const containerRef = useRef(null);
    const isFlippingRef = useRef(false);
    const flipTimeoutRef = useRef(null);
    const dragRotateRef = useRef({ active: false, startX: 0, startY: 0, baseYaw: 0, basePitch: 0 });
    const touchGestureRef = useRef({ mode: null, startX: 0, startY: 0, baseYaw: 0, basePitch: 0, startDist: 0, baseZoom: 1.0, moved: false });

    const [loading, setLoading] = useState(true);
    const [renderingPage, setRenderingPage] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const startPage = Math.max(1, parseInt(book?.initialPage || book?.lastReadPage || 1, 10) || 1);
    const [numPages, setNumPages] = useState(0);
    const [pageNumber, setPageNumber] = useState(1);
    const [jumpPageInput, setJumpPageInput] = useState('1');
    const [pdfDoc, setPdfDoc] = useState(null);

    const [viewportSize, setViewportSize] = useState(() => ({
        width: typeof window !== 'undefined' ? window.innerWidth : 1280,
        height: typeof window !== 'undefined' ? window.innerHeight : 800
    }));

    const isMobileViewport = viewportSize.width < 640;
    const isTabletViewport = viewportSize.width >= 640 && viewportSize.width <= 1100;

    // Full Book / Page Zoom Scale (0.7 = 70%, 1.0 = Fit 100%, up to 2.6 = 260%)
    const [zoomLevel, setZoomLevel] = useState(1.0);

    // Clean Format-Preserving Text Zoom Scale (0.85 = 85%, 1.0 = 100%, up to 2.0 = 200%)
    const [textZoomLevel, setTextZoomLevel] = useState(1.0);

    // Overflow indicator when zoomed text exceeds page height
    const [hasTextOverflow, setHasTextOverflow] = useState(false);

    // 3D Book Rotation Angles (Degrees)
    const [bookYaw, setBookYaw] = useState(0);
    const [bookPitch, setBookPitch] = useState(0);

    // 2-Page Spread vs Single-Page Mode
    const [bookSpreadMode, setBookSpreadMode] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth >= 768 : true
    );
    const [flipDirection, setFlipDirection] = useState(null);
    const [flipAngle, setFlipAngle] = useState(0);

    // Editorial UI States
    const [readerTheme, setReaderTheme] = useState('light');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [tocSections, setTocSections] = useState([]);
    const [bookmarks, setBookmarks] = useState([]);
    const [isBlurred, setIsBlurred] = useState(false);

    const realId = typeof book === 'object' && book !== null
        ? (book.id || book.Id || book.itemNo || book.ItemNo || book.bookId)
        : book;

    const bookTitle = book?.itemName || book?.ItemName || book?.title || "Secured Book View";
    const bookAuthor = book?.authorName || book?.AuthorName || book?.author || "B. Jain Publishers";
    const bookCategory = book?.categoryName || book?.CategoryName || book?.categoryCode || "Clinical Edition";
    const userEmail = user?.email || user?.Email || "reader@bjain.com";
    const bookmarkStorageKey = `bjain_drm_bookmarks_${realId || 'default'}`;

    useEffect(() => {
        return () => {
            if (flipTimeoutRef.current) clearTimeout(flipTimeoutRef.current);
            isFlippingRef.current = false;
        };
    }, []);

    // Track Mobile / iPad / Desktop viewport & orientation changes
    useEffect(() => {
        const handleResize = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;
            setViewportSize({ width: w, height: h });
            if (w < 700) {
                setBookSpreadMode(false);
            }
        };
        window.addEventListener('resize', handleResize);
        window.addEventListener('orientationchange', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('orientationchange', handleResize);
        };
    }, []);

    // Inject Studio-Grade Hardcover Book, Watermark & Clean Text Zoom Styles
    useEffect(() => {
        const oldStyle = document.getElementById('bjain-physical-book-flip-css');
        if (oldStyle) oldStyle.remove();

        const st = document.createElement('style');
        st.id = 'bjain-physical-book-flip-css';
        st.innerHTML = `
            .drm-wood-desk {
                background-color: #9e764c;
                background-image:
                    radial-gradient(ellipse at center, rgba(255,245,230,0.16) 0%, rgba(32,18,6,0.52) 100%),
                    repeating-linear-gradient(0deg, rgba(65,38,14,0.13) 0px, rgba(65,38,14,0.13) 2px, transparent 2px, transparent 14px),
                    linear-gradient(90deg, #8b633b 0%, #a98054 32%, #986f45 68%, #7e5832 100%);
                -webkit-overflow-scrolling: touch;
            }
            .drm-desk-scroll-stage {
                display: flex;
                min-width: 100%;
                min-height: 100%;
                width: max-content;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            @media (min-width: 640px) {
                .drm-desk-scroll-stage {
                    padding: 24px 32px;
                }
            }
            .drm-book-perspective {
                perspective: 2200px;
            }
            .drm-3d-rotatable-book {
                transform-style: preserve-3d;
                transition: transform 0.2s ease-out;
                will-change: transform;
                touch-action: pan-x pan-y;
            }
            .drm-3d-rotatable-book.is-dragging {
                transition: none;
            }
            .drm-hardcover-board {
                background: linear-gradient(180deg, #6e1418 0%, #8b1c21 50%, #590e12 100%);
                padding: 6px 8px 9px 8px;
                border-radius: 10px;
                transform-style: preserve-3d;
                box-shadow:
                    0 24px 50px -12px rgba(18, 9, 2, 0.72),
                    0 10px 20px -6px rgba(0, 0, 0, 0.45),
                    inset 0 1px 1px rgba(255, 255, 255, 0.22);
            }
            @media (min-width: 768px) {
                .drm-hardcover-board {
                    padding: 8px 10px 11px 10px;
                    box-shadow:
                        0 32px 65px -12px rgba(18, 9, 2, 0.72),
                        0 12px 24px -6px rgba(0, 0, 0, 0.45),
                        inset 0 1px 1px rgba(255, 255, 255, 0.22);
                }
            }
            .drm-page-stack-left {
                padding-left: 8px;
                background: repeating-linear-gradient(
                    90deg,
                    #d6d1c7 0px,
                    #f5f2eb 1.5px,
                    #c8c2b6 3px
                );
                border-radius: 8px 0 0 8px;
                box-shadow: inset 3px 0 6px rgba(0,0,0,0.18);
            }
            .drm-page-stack-right {
                padding-right: 8px;
                background: repeating-linear-gradient(
                    270deg,
                    #d6d1c7 0px,
                    #f5f2eb 1.5px,
                    #c8c2b6 3px
                );
                border-radius: 0 8px 8px 0;
                box-shadow: inset -3px 0 6px rgba(0,0,0,0.18);
            }
            @media (min-width: 768px) {
                .drm-page-stack-left { padding-left: 11px; }
                .drm-page-stack-right { padding-right: 11px; }
            }
            .drm-paper-leaf-left {
                border-radius: 6px 14px 10px 4px / 10px 18px 8px 4px;
                background-image: linear-gradient(
                    90deg,
                    rgba(0,0,0,0.06) 0%,
                    rgba(255,255,255,0) 7%,
                    rgba(255,255,255,0.25) 75%,
                    rgba(15,23,42,0.07) 93%,
                    rgba(15,23,42,0.26) 100%
                );
                box-shadow: inset -12px 0 22px -10px rgba(0,0,0,0.28);
            }
            .drm-paper-leaf-right {
                border-radius: 14px 6px 4px 10px / 18px 10px 4px 8px;
                background-image: linear-gradient(
                    270deg,
                    rgba(0,0,0,0.06) 0%,
                    rgba(255,255,255,0) 7%,
                    rgba(255,255,255,0.25) 75%,
                    rgba(15,23,42,0.06) 93%,
                    rgba(15,23,42,0.24) 100%
                );
                box-shadow: inset 12px 0 22px -10px rgba(0,0,0,0.25);
            }
            .drm-flip-leaf {
                transform-style: preserve-3d;
                will-change: transform;
            }
            .drm-flip-face {
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
            }
            .drm-flip-face-back {
                transform: rotateY(180deg);
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
            }
            .drm-page-curl-corner {
                background: linear-gradient(135deg, transparent 50%, rgba(15,23,42,0.12) 54%, rgba(255,255,255,0.95) 62%, rgba(203,213,225,0.9) 100%);
                box-shadow: -3px -3px 10px rgba(0,0,0,0.18);
                transition: width 0.22s ease, height 0.22s ease;
            }
            .drm-page-host:hover .drm-page-curl-corner {
                width: 42px;
                height: 42px;
            }
            /* Persistent Non-Removable DRM Watermark Guard */
            .drm-persistent-watermark-layer {
                position: absolute;
                inset: 0;
                overflow: hidden;
                pointer-events: none;
                z-index: 25;
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                grid-template-rows: repeat(3, minmax(0, 1fr));
                align-items: center;
                justify-items: center;
                padding: 8px;
            }
            .drm-persistent-watermark-item {
                font-size: 11px;
                font-weight: 800;
                letter-spacing: 0.04em;
                color: rgba(190, 30, 45, 0.20);
                transform: rotate(-28deg);
                white-space: nowrap;
                user-select: none;
                pointer-events: none;
            }
            /* Clean Same-Structure Text Zoom Reader Overlay */
            .drm-text-zoom-layer {
                position: absolute;
                inset: 0;
                overflow-y: auto;
                overflow-x: hidden;
                -webkit-overflow-scrolling: touch;
                pointer-events: none;
                z-index: 15;
                box-sizing: border-box;
            }
            .drm-text-zoom-layer.is-active {
                pointer-events: auto;
            }
            .drm-text-zoom-sheet {
                width: 100%;
                min-height: 100%;
                padding: 12px 14px;
                box-sizing: border-box;
                font-family: Georgia, 'Times New Roman', serif;
                letter-spacing: normal;
                word-spacing: normal;
            }
            .drm-text-zoom-line {
                margin: 0 0 0.42em 0;
                max-width: 100%;
                overflow-wrap: break-word;
                word-break: normal;
            }
            .drm-text-zoom-heading {
                font-weight: 700;
                margin: 0.65em 0 0.35em 0;
                max-width: 100%;
                overflow-wrap: break-word;
            }
        `;
        document.head.appendChild(st);

        if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
    }, []);

    // Drag-to-Rotate 3D Book Handler (Mouse)
    useEffect(() => {
        const onMouseMove = (e) => {
            if (!dragRotateRef.current.active) return;
            const dx = e.clientX - dragRotateRef.current.startX;
            const dy = e.clientY - dragRotateRef.current.startY;
            const nextYaw = Math.max(-24, Math.min(24, Number((dragRotateRef.current.baseYaw + dx * 0.14).toFixed(1))));
            const nextPitch = Math.max(-16, Math.min(16, Number((dragRotateRef.current.basePitch - dy * 0.12).toFixed(1))));
            setBookYaw(nextYaw);
            setBookPitch(nextPitch);
        };

        const onMouseUp = () => {
            if (dragRotateRef.current.active) {
                dragRotateRef.current.active = false;
            }
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };
    }, []);

    const handleCoverMouseDown = (e) => {
        if (e.target.closest('.drm-page-host')) return;
        dragRotateRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            baseYaw: bookYaw,
            basePitch: bookPitch
        };
    };

    // Touch Support for Mobile & iPad (1-finger 3D cover tilt, 2-finger pinch zoom, tap detection)
    const handleTouchStart = (e) => {
        if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            touchGestureRef.current = {
                mode: 'pinch',
                startDist: Math.hypot(dx, dy) || 1,
                baseZoom: zoomLevel,
                moved: true
            };
        } else if (e.touches.length === 1) {
            const isCover = !e.target.closest('.drm-page-host');
            touchGestureRef.current = {
                mode: isCover ? 'rotate' : 'tap',
                startX: e.touches[0].clientX,
                startY: e.touches[0].clientY,
                baseYaw: bookYaw,
                basePitch: bookPitch,
                moved: false
            };
        } else {
            touchGestureRef.current.mode = null;
        }
    };

    const handleTouchMove = (e) => {
        const g = touchGestureRef.current;
        if (!g.mode) return;

        if (g.mode === 'pinch' && e.touches.length === 2) {
            g.moved = true;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const dist = Math.hypot(dx, dy) || g.startDist;
            const ratio = dist / g.startDist;
            const nextZoom = Math.max(0.7, Math.min(2.6, Number((g.baseZoom * ratio).toFixed(2))));
            setZoomLevel(nextZoom);
        } else if (e.touches.length === 1) {
            const dx = e.touches[0].clientX - g.startX;
            const dy = e.touches[0].clientY - g.startY;
            if (Math.hypot(dx, dy) > 8) {
                g.moved = true;
            }
            if (g.mode === 'rotate' && g.moved) {
                const nextYaw = Math.max(-24, Math.min(24, Number((g.baseYaw + dx * 0.16).toFixed(1))));
                const nextPitch = Math.max(-16, Math.min(16, Number((g.basePitch - dy * 0.14).toFixed(1))));
                setBookYaw(nextYaw);
                setBookPitch(nextPitch);
            }
        }
    };

    const handleTouchEnd = () => {
        setTimeout(() => {
            touchGestureRef.current.mode = null;
            touchGestureRef.current.moved = false;
        }, 0);
    };

    // Load Bookmarks
    useEffect(() => {
        try {
            const saved = localStorage.getItem(bookmarkStorageKey);
            if (saved) setBookmarks(JSON.parse(saved));
        } catch (e) { }
    }, [bookmarkStorageKey]);

    const toggleBookmark = () => {
        setBookmarks(prev => {
            const exists = prev.some(b => b.page === pageNumber);
            let updated;
            if (exists) {
                updated = prev.filter(b => b.page !== pageNumber);
            } else {
                const matchedSec = tocSections.find(s => s.page === pageNumber);
                updated = [
                    ...prev,
                    {
                        page: pageNumber,
                        label: matchedSec ? matchedSec.title : `Bookmarked Page ${pageNumber}`
                    }
                ].sort((a, b) => a.page - b.page);
            }
            try {
                localStorage.setItem(bookmarkStorageKey, JSON.stringify(updated));
            } catch (e) { }
            return updated;
        });
    };

    const isCurrentPageBookmarked = bookmarks.some(b => b.page === pageNumber);

    // Safe Page Dimensions that never clip top/bottom/sides on mobile, iPad, or desktop
    const getTargetPageDimensions = useCallback((page) => {
        const baseViewport = page.getViewport({ scale: 1 });
        const availW = containerRef.current ? containerRef.current.clientWidth : viewportSize.width;
        const availH = containerRef.current ? containerRef.current.clientHeight : (viewportSize.height - 104);

        const isNarrow = availW < 640;
        const hPad = isNarrow ? 44 : (bookSpreadMode ? 140 : 100);
        const vPad = isNarrow ? 96 : 124;

        const maxSingleW = bookSpreadMode
            ? Math.max(180, (availW - hPad) / 2)
            : Math.max(220, availW - hPad);
        const maxSingleH = Math.max(220, availH - vPad);

        const fitScale = Math.min(maxSingleW / baseViewport.width, maxSingleH / baseViewport.height);
        const displayWidth = Math.max(160, Math.round(baseViewport.width * fitScale * zoomLevel));
        const displayHeight = Math.max(200, Math.round(baseViewport.height * fitScale * zoomLevel));

        const dpr = Math.min(window.devicePixelRatio || 1.5, 2.5);
        const renderScale = Math.max(fitScale * zoomLevel * dpr, 0.5);

        return { displayWidth, displayHeight, renderScale };
    }, [bookSpreadMode, zoomLevel, viewportSize.width, viewportSize.height]);

    // Group PDF text items into clean reading lines in original order without overlap or horizontal clipping
    const renderTextZoomLayer = useCallback(async (page, pageNum, textLayerEl, displayWidth, displayHeight) => {
        if (!textLayerEl) return;

        textLayerEl.style.width = `${displayWidth}px`;
        textLayerEl.style.height = `${displayHeight}px`;

        const isTextZoomActive = Math.abs(textZoomLevel - 1.0) > 0.01 && pageNum >= 1 && pageNum <= (pdfDoc?.numPages || 0);

        if (!isTextZoomActive) {
            textLayerEl.classList.remove('is-active');
            textLayerEl.innerHTML = '';
            setHasTextOverflow(false);
            return;
        }

        try {
            const textContent = await page.getTextContent();
            const rawItems = Array.isArray(textContent?.items)
                ? textContent.items.filter(it => typeof it.str === 'string' && it.str.trim().length > 0)
                : [];

            if (rawItems.length === 0) {
                textLayerEl.classList.remove('is-active');
                textLayerEl.innerHTML = '';
                setHasTextOverflow(false);
                return;
            }

            const baseViewport = page.getViewport({ scale: 1 });
            const pageViewport = page.getViewport({ scale: displayWidth / baseViewport.width });

            const positioned = rawItems.map((item) => {
                const tx = window.pdfjsLib.Util.transform(pageViewport.transform, item.transform);
                const fontSize = Math.max(9, Math.hypot(tx[2], tx[3]));
                return {
                    str: item.str.trim(),
                    x: tx[4],
                    y: tx[5],
                    fontSize
                };
            });

            positioned.sort((a, b) => {
                const dy = a.y - b.y;
                if (Math.abs(dy) > Math.min(a.fontSize, b.fontSize) * 0.55) return dy;
                return a.x - b.x;
            });

            const lines = [];
            for (const p of positioned) {
                const lastLine = lines[lines.length - 1];
                const yTol = Math.max(4, p.fontSize * 0.55);
                if (lastLine && Math.abs(lastLine.y - p.y) <= yTol) {
                    const prevToken = lastLine.tokens[lastLine.tokens.length - 1];
                    const needSpace = prevToken && !prevToken.endsWith('-') && !p.str.startsWith(',') && !p.str.startsWith('.');
                    lastLine.text = `${lastLine.text}${needSpace ? ' ' : ''}${p.str}`;
                    lastLine.tokens.push(p.str);
                    lastLine.maxFont = Math.max(lastLine.maxFont, p.fontSize);
                } else {
                    lines.push({
                        y: p.y,
                        text: p.str,
                        tokens: [p.str],
                        maxFont: p.fontSize
                    });
                }
            }

            const solidBgMap = {
                light: '#faf8f3',
                sepia: '#f4ebd7',
                dark: '#131d31'
            };
            const colorMap = {
                light: '#1e293b',
                sepia: '#3d3222',
                dark: '#e2e8f0'
            };

            const boxBg = solidBgMap[readerTheme] || solidBgMap.light;
            const textColor = colorMap[readerTheme] || colorMap.light;

            const escapeHtml = (s) => s
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');

            const baseBodyFont = Math.max(11, Math.min(15, displayWidth / 34));
            const scaledFontPx = Number((baseBodyFont * textZoomLevel).toFixed(1));
            const lineHeightRatio = 1.48;

            const linesHtml = lines.map((ln) => {
                const isHeading = ln.maxFont > 12.5 && ln.text.length <= 90;
                const itemSize = isHeading
                    ? Number((scaledFontPx * 1.15).toFixed(1))
                    : scaledFontPx;
                const cls = isHeading ? 'drm-text-zoom-heading' : 'drm-text-zoom-line';
                return `<p class="${cls}" style="font-size:${itemSize}px;line-height:${lineHeightRatio};color:${textColor};">${escapeHtml(ln.text)}</p>`;
            }).join('');

            textLayerEl.classList.add('is-active');
            textLayerEl.innerHTML = `
                <div
                    class="drm-text-zoom-sheet"
                    style="background-color:${boxBg};"
                    onClick="event.stopPropagation()"
                >
                    ${linesHtml}
                </div>
            `;

            const estimatedContentHeight = lines.length * scaledFontPx * lineHeightRatio + 36;
            const overflows = textZoomLevel > 1.02 && estimatedContentHeight > displayHeight * 0.98;
            setHasTextOverflow(prev => prev || overflows);
        } catch (e) {
            textLayerEl.classList.remove('is-active');
            textLayerEl.innerHTML = '';
        }
    }, [textZoomLevel, pdfDoc, readerTheme]);

    // Draw Diagonal DRM Watermark Grid Across Canvas
    const drawWatermarkOnCanvas = (canvasEl, renderScale, email) => {
        if (!canvasEl) return;
        const ctx = canvasEl.getContext('2d');
        if (!ctx || canvasEl.width === 0 || canvasEl.height === 0) return;

        ctx.save();
        const safeScale = Math.max(0.65, renderScale || 1);
        const fontSize = Math.max(15, Math.round(15 * safeScale));
        ctx.font = `900 ${fontSize}px 'Segoe UI', Arial, sans-serif`;
        ctx.fillStyle = "rgba(190, 30, 45, 0.24)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.rotate((-28 * Math.PI) / 180);

        const watermarkText = `USER ID: ${email}  |  ${new Date().toLocaleDateString('en-IN')}  |  B. JAIN DRM`;
        const textMetrics = ctx.measureText(watermarkText);
        const stepX = Math.max(Math.round(textMetrics.width + 80 * safeScale), 260);
        const stepY = Math.max(Math.round(145 * safeScale), 125);

        const diag = Math.hypot(canvasEl.width, canvasEl.height);
        for (let y = -diag; y < diag * 2; y += stepY) {
            const rowOffset = (Math.abs(Math.round(y / stepY)) % 2) * (stepX / 2);
            for (let x = -diag; x < diag * 2; x += stepX) {
                ctx.fillText(watermarkText, x + rowOffset, y);
            }
        }
        ctx.restore();
    };

    const renderSingleCanvas = useCallback(async (pageNum, canvasEl, textLayerEl = null) => {
        if (!pdfDoc || !canvasEl) return;
        if (pageNum < 1 || pageNum > pdfDoc.numPages) {
            const ctx = canvasEl.getContext('2d');
            ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
            if (textLayerEl) {
                textLayerEl.classList.remove('is-active');
                textLayerEl.innerHTML = '';
            }
            return;
        }

        const page = await pdfDoc.getPage(pageNum);
        const { displayWidth, displayHeight, renderScale } = getTargetPageDimensions(page);
        const viewport = page.getViewport({ scale: renderScale });
        const context = canvasEl.getContext('2d');

        canvasEl.width = viewport.width;
        canvasEl.height = viewport.height;

        canvasEl.style.width = `${displayWidth}px`;
        canvasEl.style.height = `${displayHeight}px`;

        await page.render({ canvasContext: context, viewport }).promise;

        drawWatermarkOnCanvas(canvasEl, renderScale, userEmail);

        if (textLayerEl) {
            await renderTextZoomLayer(page, pageNum, textLayerEl, displayWidth, displayHeight);
        }
    }, [pdfDoc, userEmail, getTargetPageDimensions, renderTextZoomLayer]);

    // Reliable Page Navigation & 3D Flip Engine (Single Page & Double Spread, Mobile / iPad / Desktop)
    const triggerPhysicalPageFlip = useCallback(async (direction) => {
        if (!pdfDoc || loading || numPages <= 0) return;

        const currentAnchor = bookSpreadMode
            ? (pageNumber % 2 === 1 ? pageNumber : Math.max(1, pageNumber - 1))
            : pageNumber;

        const step = bookSpreadMode ? 2 : 1;
        const targetPage = direction === 'next'
            ? Math.min(currentAnchor + step, numPages)
            : Math.max(currentAnchor - step, 1);

        if (targetPage === currentAnchor) return;

        if (flipTimeoutRef.current) {
            clearTimeout(flipTimeoutRef.current);
            flipTimeoutRef.current = null;
        }

        setHasTextOverflow(false);

        if (isMobileViewport) {
            isFlippingRef.current = false;
            setFlipDirection(null);
            setFlipAngle(0);
            setPageNumber(targetPage);
            return;
        }

        isFlippingRef.current = true;
        setFlipDirection(direction);
        setFlipAngle(0);

        try {
            if (bookSpreadMode) {
                if (direction === 'next') {
                    const currentRightPg = Math.min(currentAnchor + 1, numPages);
                    if (flipFrontCanvasRef.current) await renderSingleCanvas(currentRightPg, flipFrontCanvasRef.current);
                    if (flipBackCanvasRef.current) await renderSingleCanvas(targetPage, flipBackCanvasRef.current);
                } else {
                    const prevRightPg = Math.min(targetPage + 1, numPages);
                    if (flipFrontCanvasRef.current) await renderSingleCanvas(currentAnchor, flipFrontCanvasRef.current);
                    if (flipBackCanvasRef.current) await renderSingleCanvas(prevRightPg, flipBackCanvasRef.current);
                }
            } else {
                if (flipFrontCanvasRef.current) await renderSingleCanvas(pageNumber, flipFrontCanvasRef.current);
                if (flipBackCanvasRef.current) await renderSingleCanvas(targetPage, flipBackCanvasRef.current);
            }
        } catch (e) { }

        const duration = 420;
        let startTs = null;
        let finished = false;

        const finalizeFlip = () => {
            if (finished) return;
            finished = true;
            if (flipTimeoutRef.current) {
                clearTimeout(flipTimeoutRef.current);
                flipTimeoutRef.current = null;
            }
            setPageNumber(targetPage);
            setFlipDirection(null);
            setFlipAngle(0);
            isFlippingRef.current = false;
        };

        flipTimeoutRef.current = setTimeout(finalizeFlip, duration + 120);

        const animateFlip = (ts) => {
            if (finished) return;
            if (!startTs) startTs = ts;
            const elapsed = ts - startTs;
            const t = Math.min(elapsed / duration, 1);
            const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            setFlipAngle(eased * 180);

            if (t < 1) {
                requestAnimationFrame(animateFlip);
            } else {
                finalizeFlip();
            }
        };

        requestAnimationFrame(animateFlip);
    }, [pdfDoc, bookSpreadMode, pageNumber, numPages, loading, isMobileViewport, renderSingleCanvas]);

    // Click handler for page surfaces in both Single Page & Double Spread modes
    const handlePageSurfaceClick = (e, side) => {
        if (touchGestureRef.current.moved) return;

        if (!bookSpreadMode) {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const isLeftHalf = clickX < rect.width * 0.35;
            if (isLeftHalf && pageNumber > 1) {
                triggerPhysicalPageFlip('prev');
            } else if (pageNumber < numPages) {
                triggerPhysicalPageFlip('next');
            } else if (pageNumber > 1) {
                triggerPhysicalPageFlip('prev');
            }
            return;
        }

        if (side === 'left') {
            if (leftDisplayPage > 1) {
                triggerPhysicalPageFlip('prev');
            } else if (rightDisplayPage <= numPages) {
                triggerPhysicalPageFlip('next');
            }
        } else {
            if (rightDisplayPage <= numPages && leftDisplayPage + 2 <= numPages) {
                triggerPhysicalPageFlip('next');
            } else if (leftDisplayPage > 1) {
                triggerPhysicalPageFlip('prev');
            }
        }
    };

    // Draw Left & Right Open Book Pages
    useEffect(() => {
        if (!pdfDoc) return;
        let cancelled = false;

        const drawSpread = async () => {
            setRenderingPage(true);
            setHasTextOverflow(false);
            try {
                if (bookSpreadMode) {
                    const leftPg = pageNumber % 2 === 1 ? pageNumber : Math.max(1, pageNumber - 1);
                    const rightPg = leftPg + 1;

                    if (leftCanvasRef.current) {
                        await renderSingleCanvas(leftPg, leftCanvasRef.current, leftTextLayerRef.current);
                    }
                    if (!cancelled && rightCanvasRef.current) {
                        if (rightPg <= numPages) {
                            await renderSingleCanvas(rightPg, rightCanvasRef.current, rightTextLayerRef.current);
                        } else if (leftCanvasRef.current) {
                            rightCanvasRef.current.width = leftCanvasRef.current.width;
                            rightCanvasRef.current.height = leftCanvasRef.current.height;
                            rightCanvasRef.current.style.width = leftCanvasRef.current.style.width;
                            rightCanvasRef.current.style.height = leftCanvasRef.current.style.height;
                            const ctx = rightCanvasRef.current.getContext('2d');
                            ctx.clearRect(0, 0, rightCanvasRef.current.width, rightCanvasRef.current.height);
                            if (rightTextLayerRef.current) {
                                rightTextLayerRef.current.classList.remove('is-active');
                                rightTextLayerRef.current.innerHTML = '';
                            }
                        }
                    }
                } else {
                    if (leftCanvasRef.current) {
                        await renderSingleCanvas(pageNumber, leftCanvasRef.current, leftTextLayerRef.current);
                    }
                    if (rightTextLayerRef.current) {
                        rightTextLayerRef.current.classList.remove('is-active');
                        rightTextLayerRef.current.innerHTML = '';
                    }
                }
                if (!cancelled) setJumpPageInput(String(pageNumber));
            } catch (err) {
                if (err?.name !== 'RenderingCancelledException') {
                    console.error("Spread render notice:", err);
                }
            } finally {
                if (!cancelled) setRenderingPage(false);
            }
        };

        drawSpread();
        return () => { cancelled = true; };
    }, [pdfDoc, pageNumber, zoomLevel, textZoomLevel, bookSpreadMode, sidebarOpen, numPages, viewportSize.width, viewportSize.height, renderSingleCanvas]);

    // DRM Anti-Copy, Print, DevTools & Keyboard Shortcuts
    useEffect(() => {
        const blockShortcuts = (e) => {
            if (
                ((e.ctrlKey || e.metaKey) && ['p', 's', 'u', 'c'].includes(e.key.toLowerCase())) ||
                ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(e.key.toLowerCase())) ||
                e.key === 'F12'
            ) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }
            if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === '+' || e.key === '=')) {
                e.preventDefault();
                setTextZoomLevel(prev => Math.min(Number((prev + 0.15).toFixed(2)), 2.0));
                return false;
            }
            if ((e.ctrlKey || e.metaKey) && e.altKey && e.key === '-') {
                e.preventDefault();
                setTextZoomLevel(prev => Math.max(Number((prev - 0.15).toFixed(2)), 0.85));
                return false;
            }
            if ((e.ctrlKey || e.metaKey) && e.altKey && e.key === '0') {
                e.preventDefault();
                setTextZoomLevel(1.0);
                setHasTextOverflow(false);
                return false;
            }
            if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=')) {
                e.preventDefault();
                setZoomLevel(prev => Math.min(Number((prev + 0.2).toFixed(2)), 2.6));
                return false;
            }
            if ((e.ctrlKey || e.metaKey) && e.key === '-') {
                e.preventDefault();
                setZoomLevel(prev => Math.max(Number((prev - 0.2).toFixed(2)), 0.7));
                return false;
            }
            if ((e.ctrlKey || e.metaKey) && e.key === '0') {
                e.preventDefault();
                setZoomLevel(1.0);
                setTextZoomLevel(1.0);
                setHasTextOverflow(false);
                setBookYaw(0);
                setBookPitch(0);
                return false;
            }
            if (e.key === 'PrintScreen') {
                e.preventDefault();
                setIsBlurred(true);
                setTimeout(() => setIsBlurred(false), 2000);
                return false;
            }
            if (e.key === 'ArrowRight' || e.key === 'PageDown') {
                e.preventDefault();
                triggerPhysicalPageFlip('next');
            } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
                e.preventDefault();
                triggerPhysicalPageFlip('prev');
            }
        };

        const blockContextMenu = (e) => {
            e.preventDefault();
            return false;
        };

        const handleVisibility = () => {
            if (document.hidden) setIsBlurred(true);
            else setTimeout(() => setIsBlurred(false), 300);
        };

        const printStyle = document.createElement('style');
        printStyle.id = 'drm-print-blocker';
        printStyle.innerHTML = `@media print { body * { display: none !important; visibility: hidden !important; } }`;
        document.head.appendChild(printStyle);

        window.addEventListener('keydown', blockShortcuts, true);
        document.addEventListener('keydown', blockShortcuts, true);
        document.addEventListener('contextmenu', blockContextMenu, true);
        document.addEventListener('visibilitychange', handleVisibility);

        return () => {
            window.removeEventListener('keydown', blockShortcuts, true);
            document.removeEventListener('keydown', blockShortcuts, true);
            document.removeEventListener('contextmenu', blockContextMenu, true);
            document.removeEventListener('visibilitychange', handleVisibility);
            const existingStyle = document.getElementById('drm-print-blocker');
            if (existingStyle) existingStyle.remove();
        };
    }, [triggerPhysicalPageFlip]);

    // Load PDF Stream
    useEffect(() => {
        let isMounted = true;
        setLoading(true);
        setErrorMsg('');

        const loadPdfStream = async () => {
            try {
                if (!realId) throw new Error("Invalid Book Identifier!");

                const encodedVal = encodeURIComponent(realId);
                const endpoints = book?.streamUrl
                    ? [book.streamUrl]
                    : [
                        `/api/author/book/view-pdf/${encodedVal}`,
                        `/api/journal/view-pdf/${encodedVal}`,
                        `/api/reader/stream-book/${encodedVal}`,
                        `/api/reader/reader/stream-book/${encodedVal}`
                    ];

                let arrayBuffer = null;
                let lastStatus = 404;

                for (const url of endpoints) {
                    try {
                        const res = await fetch(url, { headers: { 'Accept': 'application/pdf' } });
                        if (res.ok) {
                            arrayBuffer = await res.arrayBuffer();
                            if (arrayBuffer && arrayBuffer.byteLength > 0) break;
                        } else {
                            lastStatus = res.status;
                        }
                    } catch (e) { }
                }

                if (!arrayBuffer || arrayBuffer.byteLength === 0) {
                    throw new Error(`PDF Stream Load Failed (Status: ${lastStatus}). File missing or access denied.`);
                }

                const loadingTask = window.pdfjsLib.getDocument({
                    data: arrayBuffer,
                    disableAutoFetch: true,
                    disableStream: true
                });
                const pdf = await loadingTask.promise;

                if (isMounted) {
                    setPdfDoc(pdf);
                    setNumPages(pdf.numPages);
                    const safePage = Math.min(Math.max(1, startPage), pdf.numPages || 1);
                    setPageNumber(safePage);
                    setJumpPageInput(String(safePage));

                    try {
                        const outline = await pdf.getOutline();
                        if (outline && outline.length > 0) {
                            const resolvedSections = [];
                            for (let i = 0; i < Math.min(outline.length, 50); i++) {
                                const item = outline[i];
                                let destPage = i + 1;
                                try {
                                    const dest = typeof item.dest === 'string'
                                        ? await pdf.getDestination(item.dest)
                                        : item.dest;
                                    if (Array.isArray(dest) && dest[0]) {
                                        const idx = await pdf.getPageIndex(dest[0]);
                                        destPage = idx + 1;
                                    }
                                } catch (e) { }
                                resolvedSections.push({
                                    title: item.title || `Section ${i + 1}`,
                                    page: destPage
                                });
                            }
                            if (isMounted && resolvedSections.length > 0) {
                                setTocSections(resolvedSections);
                            }
                        } else {
                            const step = pdf.numPages <= 20 ? 4 : 10;
                            const generated = [];
                            for (let p = 1; p <= pdf.numPages; p += step) {
                                generated.push({
                                    title: p === 1 ? 'Cover & Front Matter' : `Section — Pages ${p}–${Math.min(p + step - 1, pdf.numPages)}`,
                                    page: p
                                });
                            }
                            if (isMounted) setTocSections(generated);
                        }
                    } catch (outlineErr) { }

                    setLoading(false);
                }
            } catch (err) {
                if (isMounted) {
                    setErrorMsg(err.message || "Failed to render PDF memory stream.");
                    setLoading(false);
                }
            }
        };

        loadPdfStream();
        return () => { isMounted = false; };
    }, [realId]);

    // Auto-Save Reading Progress
    useEffect(() => {
        if (!pdfDoc || !realId || numPages <= 0) return;
        if (book?.itemType === 'Journal' || (book?.streamUrl && book.streamUrl.includes('/journal/'))) return;

        const saveTimer = setTimeout(() => {
            fetch('/Reader/api/save-progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookId: realId,
                    lastReadPage: pageNumber,
                    totalPages: numPages
                })
            }).catch(() => { });
        }, 500);

        return () => clearTimeout(saveTimer);
    }, [pdfDoc, realId, pageNumber, numPages, book]);

    const handleZoomIn = () => setZoomLevel(prev => Math.min(Number((prev + 0.2).toFixed(2)), 2.6));
    const handleZoomOut = () => setZoomLevel(prev => Math.max(Number((prev - 0.2).toFixed(2)), 0.7));
    const handleZoomReset = () => setZoomLevel(1.0);

    const handleTextZoomIn = () => setTextZoomLevel(prev => Math.min(Number((prev + 0.15).toFixed(2)), 2.0));
    const handleTextZoomOut = () => setTextZoomLevel(prev => Math.max(Number((prev - 0.15).toFixed(2)), 0.85));
    const handleTextZoomReset = () => {
        setTextZoomLevel(1.0);
        setHasTextOverflow(false);
    };

    const rotateLeft = () => setBookYaw(prev => Math.max(-24, prev - 6));
    const rotateRight = () => setBookYaw(prev => Math.min(24, prev + 6));
    const tiltUp = () => setBookPitch(prev => Math.min(16, prev + 4));
    const tiltDown = () => setBookPitch(prev => Math.max(-16, prev - 4));
    const reset3DRotation = () => { setBookYaw(0); setBookPitch(0); };

    const handleWheelScroll = (e) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            if (e.deltaY < 0) handleZoomIn();
            else if (e.deltaY > 0) handleZoomOut();
        }
    };

    const handleJumpPage = (e) => {
        e.preventDefault();
        const p = parseInt(jumpPageInput, 10);
        if (!isNaN(p) && p >= 1 && p <= numPages) {
            setPageNumber(p);
        } else {
            setJumpPageInput(pageNumber.toString());
        }
    };

    const themeConfig = {
        light: {
            paperBg: 'bg-[#faf8f3] text-slate-800',
            sidebarBg: 'bg-[#f8fafc] border-slate-200 text-slate-700',
            sidebarSub: 'text-slate-400',
            footerBg: 'bg-[#0b2240] border-white/10 text-slate-200',
            canvasFilter: 'none'
        },
        sepia: {
            paperBg: 'bg-[#f4ebd7] text-[#3d3222]',
            sidebarBg: 'bg-[#f2ead8] border-[#dfd3ba] text-[#4a3d2b]',
            sidebarSub: 'text-[#8c7a5e]',
            footerBg: 'bg-[#2c2216] border-amber-900/30 text-amber-100',
            canvasFilter: 'sepia(0.32) contrast(0.97) brightness(0.98)'
        },
        dark: {
            paperBg: 'bg-[#131d31] text-slate-200',
            sidebarBg: 'bg-[#0f172a] border-slate-800 text-slate-300',
            sidebarSub: 'text-slate-500',
            footerBg: 'bg-[#070d19] border-slate-800 text-slate-300',
            canvasFilter: 'invert(0.89) hue-rotate(180deg) contrast(0.95)'
        }
    }[readerTheme];

    const leftDisplayPage = bookSpreadMode
        ? (pageNumber % 2 === 1 ? pageNumber : Math.max(1, pageNumber - 1))
        : pageNumber;
    const rightDisplayPage = leftDisplayPage + 1;
    const isZoomed = Math.abs(zoomLevel - 1.0) > 0.01;
    const isTextZoomed = Math.abs(textZoomLevel - 1.0) > 0.01;
    const isRotated3D = bookYaw !== 0 || bookPitch !== 0;
    const watermarkStamp = `${userEmail} • B. JAIN DRM`;

    return (
        <div
            onContextMenu={(e) => e.preventDefault()}
            style={{ height: '100dvh' }}
            className="fixed inset-0 z-[100] flex flex-col select-none font-sans overflow-hidden bg-[#1a110a]">

            {/* TOP EDITORIAL READER HEADER BAR */}
            <header className="min-h-13 md:h-14 bg-[#0b2240] text-white px-2 sm:px-3 md:px-5 py-1 flex items-center justify-between border-b border-white/10 shrink-0 z-30 shadow-md gap-1.5 md:gap-2 overflow-x-auto">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(prev => !prev)}
                        title="Toggle Chapters & Bookmarks"
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition cursor-pointer shrink-0">
                        <i className="fa-solid fa-list-ul text-xs"></i>
                    </button>

                    <div className="min-w-0 max-w-[110px] sm:max-w-[200px] md:max-w-xs">
                        <h2 className="font-serif font-bold text-xs sm:text-sm md:text-base leading-tight truncate text-white">
                            {bookTitle}
                        </h2>
                        <p className="text-[10px] text-slate-300 truncate hidden sm:block">
                            {bookAuthor} • {isMobileViewport ? 'Mobile DRM' : isTabletViewport ? 'iPad DRM' : '3D DRM Edition'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 shrink-0">
                    {/* 3D BOOK ROTATION CONTROLS */}
                    <div className="hidden xl:flex items-center bg-[#132c4e] border border-white/15 rounded-lg px-1.5 py-1 gap-1 text-[11px] font-bold">
                        <span className="text-slate-300 px-1 flex items-center gap-1" title="Drag book cover or use buttons to rotate in 3D">
                            <i className="fa-solid fa-cube text-amber-400"></i> 3D:
                        </span>
                        <button type="button" onClick={rotateLeft} title="Rotate Book Left (Yaw -6°)" className="px-1.5 py-0.5 rounded hover:bg-white/15 cursor-pointer">↺</button>
                        <button type="button" onClick={rotateRight} title="Rotate Book Right (Yaw +6°)" className="px-1.5 py-0.5 rounded hover:bg-white/15 cursor-pointer">↻</button>
                        <button type="button" onClick={tiltUp} title="Tilt Book Up (Pitch +4°)" className="px-1.5 py-0.5 rounded hover:bg-white/15 cursor-pointer">↑</button>
                        <button type="button" onClick={tiltDown} title="Tilt Book Down (Pitch -4°)" className="px-1.5 py-0.5 rounded hover:bg-white/15 cursor-pointer">↓</button>
                        <button
                            type="button"
                            onClick={reset3DRotation}
                            title="Reset 3D Angle to 0°"
                            className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${isRotated3D ? 'bg-amber-400 text-slate-950 font-extrabold' : 'text-slate-300 hover:bg-white/15'}`}>
                            {bookYaw}°/{bookPitch}°
                        </button>
                    </div>

                    {/* 2-Page Spread vs Single-Page Toggle */}
                    <button
                        type="button"
                        onClick={() => setBookSpreadMode(prev => !prev)}
                        title={bookSpreadMode ? 'Switch to Single Page' : 'Switch to Open Book Spread'}
                        className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold border transition cursor-pointer ${bookSpreadMode
                            ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                            : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/20'
                            }`}>
                        <i className="fa-solid fa-book-open"></i>
                        <span className="hidden md:inline">{bookSpreadMode ? 'Open Book' : 'Single Page'}</span>
                    </button>

                    {/* Light / Sepia / Dark Theme Pill */}
                    <div className="hidden sm:flex items-center bg-[#061529] p-1 rounded-lg border border-white/10">
                        <button type="button" onClick={() => setReaderTheme('light')} className={`px-1.5 md:px-2 py-0.5 rounded text-[11px] md:text-xs font-bold cursor-pointer ${readerTheme === 'light' ? 'bg-white text-[#0b2240]' : 'text-slate-300'}`}>Light</button>
                        <button type="button" onClick={() => setReaderTheme('sepia')} className={`px-1.5 md:px-2 py-0.5 rounded text-[11px] md:text-xs font-bold cursor-pointer ${readerTheme === 'sepia' ? 'bg-[#f4ecd8] text-[#3d3222]' : 'text-slate-300'}`}>Sepia</button>
                        <button type="button" onClick={() => setReaderTheme('dark')} className={`px-1.5 md:px-2 py-0.5 rounded text-[11px] md:text-xs font-bold cursor-pointer ${readerTheme === 'dark' ? 'bg-[#1e293b] text-white' : 'text-slate-300'}`}>Dark</button>
                    </div>

                    {/* FULL BOOK / PAGE ZOOM CONTROLS */}
                    <div className="flex items-center bg-[#132c4e] border border-white/15 rounded-lg px-1.5 py-1 gap-0.5 sm:gap-1 text-[11px] sm:text-xs font-bold">
                        <button
                            type="button"
                            onClick={handleZoomOut}
                            disabled={zoomLevel <= 0.7 || loading}
                            title="Zoom Out Page"
                            className="hover:text-emerald-300 disabled:opacity-40 cursor-pointer px-1 py-0.5 rounded hover:bg-white/10">
                            A-
                        </button>
                        <button
                            type="button"
                            onClick={handleZoomReset}
                            title="Reset Page Zoom to 100%"
                            className="text-amber-300 min-w-[34px] sm:min-w-[40px] text-center cursor-pointer">
                            {Math.round(zoomLevel * 100)}%
                        </button>
                        <button
                            type="button"
                            onClick={handleZoomIn}
                            disabled={zoomLevel >= 2.6 || loading}
                            title="Zoom In Page"
                            className="hover:text-emerald-300 disabled:opacity-40 cursor-pointer px-1 py-0.5 rounded hover:bg-white/10">
                            A+
                        </button>
                    </div>

                    {/* FORMAT-PRESERVING TEXT ZOOM CONTROLS */}
                    <div className="flex items-center bg-[#0d3b36] border border-emerald-400/30 rounded-lg px-1.5 py-1 gap-0.5 sm:gap-1 text-[11px] sm:text-xs font-bold">
                        <button
                            type="button"
                            onClick={handleTextZoomOut}
                            disabled={textZoomLevel <= 0.85 || loading}
                            title="Zoom Out Text (Clean Same Structure)"
                            className="hover:text-emerald-300 disabled:opacity-40 cursor-pointer px-1 py-0.5 rounded hover:bg-white/10">
                            T-
                        </button>
                        <button
                            type="button"
                            onClick={handleTextZoomReset}
                            title="Reset Text Zoom"
                            className={`min-w-[36px] sm:min-w-[46px] text-center cursor-pointer ${isTextZoomed ? 'text-emerald-300 underline' : 'text-slate-200'}`}>
                            T {Math.round(textZoomLevel * 100)}%
                        </button>
                        <button
                            type="button"
                            onClick={handleTextZoomIn}
                            disabled={textZoomLevel >= 2.0 || loading}
                            title="Zoom In Text (Clean Same Structure; Overflow Moves to Next Page)"
                            className="hover:text-emerald-300 disabled:opacity-40 cursor-pointer px-1 py-0.5 rounded hover:bg-white/10">
                            T+
                        </button>
                    </div>

                    {/* Bookmark */}
                    <button
                        type="button"
                        onClick={toggleBookmark}
                        title={isCurrentPageBookmarked ? 'Remove Bookmark' : 'Bookmark Page'}
                        className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer ${isCurrentPageBookmarked ? 'bg-amber-500 text-slate-950' : 'bg-[#0f8a5f] hover:bg-[#0c734f] text-white'
                            }`}>
                        <i className={`fa-${isCurrentPageBookmarked ? 'solid' : 'regular'} fa-bookmark`}></i>
                        <span className="hidden lg:inline">{isCurrentPageBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                    </button>

                    {/* Close */}
                    <button
                        type="button"
                        onClick={onClose}
                        title="Close Reader"
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#be1e2d] border border-white/15 flex items-center justify-center text-white transition cursor-pointer shrink-0">
                        <i className="fa-solid fa-xmark text-sm"></i>
                    </button>
                </div>
            </header>

            {/* MAIN BODY: CHAPTER DRAWER + SCROLLABLE DESK STAGE */}
            <div className="flex-1 flex overflow-hidden relative">
                {sidebarOpen && (
                    <aside className={`w-64 sm:w-72 border-r shrink-0 flex flex-col overflow-y-auto z-20 ${themeConfig.sidebarBg}`}>
                        <div className="p-4">
                            <p className={`text-[10px] font-extrabold tracking-widest uppercase mb-3 ${themeConfig.sidebarSub}`}>
                                SECTIONS & CHAPTERS
                            </p>
                            <div className="space-y-1.5">
                                {tocSections.map((sec, idx) => {
                                    const nextSecPage = tocSections[idx + 1]?.page || (numPages + 1);
                                    const isActive = pageNumber >= sec.page && pageNumber < nextSecPage;
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => {
                                                setPageNumber(sec.page);
                                                if (isMobileViewport) setSidebarOpen(false);
                                            }}
                                            className={`w-full text-left px-3 py-2.5 rounded-xl transition cursor-pointer ${isActive ? 'bg-[#0b2240] text-white shadow-sm' : 'hover:bg-black/5'
                                                }`}>
                                            <div className="text-xs font-bold leading-snug line-clamp-2">{sec.title}</div>
                                            <div className={`text-[10px] mt-1 font-semibold ${isActive ? 'text-slate-300' : themeConfig.sidebarSub}`}>
                                                Page {sec.page}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {bookmarks.length > 0 && (
                                <div className="mt-5 pt-4 border-t border-slate-300/40">
                                    <p className={`text-[10px] font-extrabold tracking-widest uppercase mb-2 ${themeConfig.sidebarSub}`}>
                                        MY BOOKMARKS ({bookmarks.length})
                                    </p>
                                    <div className="space-y-1">
                                        {bookmarks.map((bm) => (
                                            <button
                                                key={bm.page}
                                                type="button"
                                                onClick={() => {
                                                    setPageNumber(bm.page);
                                                    if (isMobileViewport) setSidebarOpen(false);
                                                }}
                                                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer ${pageNumber === bm.page ? 'bg-emerald-700 text-white font-bold' : 'hover:bg-black/5'
                                                    }`}>
                                                <span className="truncate pr-2">{bm.label}</span>
                                                <span className="text-[10px] opacity-80 shrink-0">Pg {bm.page}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </aside>
                )}

                {/* WOODEN TABLE DESK STAGE (Clip-Free Scroll Container) */}
                <main
                    ref={containerRef}
                    onWheel={handleWheelScroll}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="flex-1 overflow-auto relative drm-wood-desk drm-book-perspective">
                    <div className="drm-desk-scroll-stage">
                        {loading ? (
                            <div className="m-auto bg-black/50 backdrop-blur-md px-6 py-5 rounded-2xl flex flex-col items-center gap-3 text-amber-100 border border-white/15 shadow-2xl">
                                <i className="fa-solid fa-book-open fa-fade text-3xl text-amber-400"></i>
                                <span className="text-xs font-bold uppercase tracking-wider">Opening 3D Hardcover DRM Edition...</span>
                            </div>
                        ) : errorMsg ? (
                            <div className="m-auto bg-red-50 border border-red-300 text-red-800 p-5 rounded-2xl text-xs font-bold max-w-md text-center shadow-xl">
                                ⚠️ {errorMsg}
                            </div>
                        ) : (
                            /* 3D ROTATABLE WRAPPER */
                            <div
                                onMouseDown={handleCoverMouseDown}
                                title="Drag cover border to rotate in 3D (or pinch with 2 fingers)"
                                style={{
                                    transform: `rotateX(${bookPitch}deg) rotateY(${bookYaw}deg)`
                                }}
                                className={`relative shrink-0 drm-3d-rotatable-book cursor-grab active:cursor-grabbing ${dragRotateRef.current.active ? 'is-dragging' : ''} ${isBlurred ? 'blur-xl opacity-30' : ''}`}>

                                {/* MAROON HARDCOVER BOOK OUTER COVER */}
                                <div className="relative drm-hardcover-board cursor-default">

                                    {/* STACKED PAPER THICKNESS */}
                                    <div className={`relative flex flex-col sm:flex-row items-stretch ${bookSpreadMode ? 'drm-page-stack-left drm-page-stack-right' : 'rounded-lg'}`}>

                                        {/* LEFT / SINGLE OPEN PAGE */}
                                        <div
                                            onClick={(e) => handlePageSurfaceClick(e, 'left')}
                                            title={bookSpreadMode ? (leftDisplayPage > 1 ? "Click for Flip Back (Previous)" : "Click for Flip Next") : "Click right side for Next page or left side for Flip Back"}
                                            className={`drm-page-host drm-paper-leaf-left relative px-3 py-3 sm:px-6 sm:py-5 ${bookSpreadMode ? 'sm:border-r border-slate-400/50' : ''} transition-colors cursor-pointer ${themeConfig.paperBg}`}>

                                            <div className="flex items-center justify-between text-[9px] sm:text-[10px] tracking-widest uppercase font-semibold opacity-60 pb-1.5 mb-2 border-b border-current/15">
                                                <span>B.JainRX</span>
                                                <span>PAGE {leftDisplayPage}</span>
                                            </div>

                                            <div ref={leftStageRef} className="relative inline-block overflow-hidden">
                                                <canvas
                                                    ref={leftCanvasRef}
                                                    style={{ filter: themeConfig.canvasFilter }}
                                                    className="block select-none pointer-events-none"
                                                />
                                                <div
                                                    ref={leftTextLayerRef}
                                                    className="drm-text-zoom-layer"
                                                />
                                                {/* Persistent Watermark Guard */}
                                                <div className="drm-persistent-watermark-layer" aria-hidden="true">
                                                    <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                    <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                    <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                    <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                    <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                    <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                </div>
                                            </div>

                                            {leftDisplayPage < numPages && (
                                                <div className="drm-page-curl-corner pointer-events-none absolute bottom-0 right-0 w-5 h-5 sm:w-6 sm:h-6 rounded-tl-lg"></div>
                                            )}
                                        </div>

                                        {/* RIGHT OPEN PAGE */}
                                        {bookSpreadMode && (
                                            <div
                                                onClick={(e) => handlePageSurfaceClick(e, 'right')}
                                                title={rightDisplayPage <= numPages ? "Click to flip next page" : "Click to flip back"}
                                                className={`drm-page-host drm-paper-leaf-right relative px-3 py-3 sm:px-6 sm:py-5 transition-colors cursor-pointer ${themeConfig.paperBg}`}>

                                                <div className="flex items-center justify-between text-[9px] sm:text-[10px] tracking-widest uppercase font-semibold opacity-60 pb-1.5 mb-2 border-b border-current/15">
                                                    <span>{bookCategory}</span>
                                                    <span>{rightDisplayPage <= numPages ? `PAGE ${rightDisplayPage}` : 'END OF BOOK'}</span>
                                                </div>

                                                <div ref={rightStageRef} className="relative inline-block overflow-hidden">
                                                    <canvas
                                                        ref={rightCanvasRef}
                                                        style={{ filter: themeConfig.canvasFilter }}
                                                        className="block select-none pointer-events-none"
                                                    />
                                                    <div
                                                        ref={rightTextLayerRef}
                                                        className="drm-text-zoom-layer"
                                                    />
                                                    {/* Persistent Watermark Guard */}
                                                    <div className="drm-persistent-watermark-layer" aria-hidden="true">
                                                        <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                        <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                        <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                        <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                        <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                        <span className="drm-persistent-watermark-item">{watermarkStamp}</span>
                                                    </div>
                                                </div>

                                                {rightDisplayPage < numPages && (
                                                    <div className="drm-page-curl-corner pointer-events-none absolute bottom-0 right-0 w-5 h-5 sm:w-6 sm:h-6 rounded-tl-lg"></div>
                                                )}
                                            </div>
                                        )}

                                        {/* 3D ANIMATED TURNING PAPER LEAF */}
                                        {flipDirection && (
                                            <div
                                                style={{
                                                    position: 'absolute',
                                                    top: 0,
                                                    bottom: 0,
                                                    left: bookSpreadMode ? 'calc(50% - 4px)' : '0',
                                                    width: bookSpreadMode ? 'calc(50% - 4px)' : '100%',
                                                    transformOrigin: 'left center',
                                                    transform: flipDirection === 'next'
                                                        ? `rotateY(${-flipAngle}deg)`
                                                        : `rotateY(${-(180 - flipAngle)}deg)`,
                                                    zIndex: 50,
                                                    pointerEvents: 'none'
                                                }}
                                                className="drm-flip-leaf">

                                                <div className={`drm-flip-face drm-paper-leaf-right absolute inset-0 px-3 py-3 sm:px-6 sm:py-5 border-l border-slate-400/60 shadow-[0_20px_40px_rgba(0,0,0,0.45)] flex flex-col justify-center items-center ${themeConfig.paperBg}`}>
                                                    <canvas
                                                        ref={flipFrontCanvasRef}
                                                        style={{ filter: themeConfig.canvasFilter }}
                                                        className="max-w-full max-h-full object-contain"
                                                    />
                                                </div>

                                                <div className={`drm-flip-face-back drm-paper-leaf-left absolute inset-0 px-3 py-3 sm:px-6 sm:py-5 border-r border-slate-400/60 shadow-[0_20px_40px_rgba(0,0,0,0.45)] flex flex-col justify-center items-center ${themeConfig.paperBg}`}>
                                                    <canvas
                                                        ref={flipBackCanvasRef}
                                                        style={{ filter: themeConfig.canvasFilter }}
                                                        className="max-w-full max-h-full object-contain"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* BOTTOM NAVIGATION FOOTER BAR */}
            <footer className={`min-h-12 border-t px-2 sm:px-4 md:px-6 py-1.5 flex items-center justify-between shrink-0 z-30 gap-2 ${themeConfig.footerBg}`}>
                <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold flex-wrap">
                    <span>
                        {bookSpreadMode && rightDisplayPage <= numPages
                            ? <>Pages <strong>{leftDisplayPage}–{rightDisplayPage}</strong> of <strong>{numPages || '—'}</strong></>
                            : <>Page <strong>{leftDisplayPage}</strong> of <strong>{numPages || '—'}</strong></>
                        }
                    </span>

                    {hasTextOverflow && leftDisplayPage < numPages && (
                        <button
                            type="button"
                            onClick={() => triggerPhysicalPageFlip('next')}
                            className="text-[10px] bg-emerald-500 text-slate-950 hover:bg-emerald-400 px-2 py-0.5 rounded font-extrabold cursor-pointer">
                            Zoom Overflow → Next Page
                        </button>
                    )}

                    {isRotated3D && (
                        <button
                            type="button"
                            onClick={reset3DRotation}
                            className="hidden sm:inline-block text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded font-bold cursor-pointer">
                            Reset 3D ({bookYaw}°, {bookPitch}°)
                        </button>
                    )}
                    {isZoomed && (
                        <button
                            type="button"
                            onClick={handleZoomReset}
                            className="text-[10px] bg-white/15 hover:bg-white/25 px-2 py-0.5 rounded font-bold cursor-pointer">
                            Reset {Math.round(zoomLevel * 100)}%
                        </button>
                    )}
                    {isTextZoomed && (
                        <button
                            type="button"
                            onClick={handleTextZoomReset}
                            className="text-[10px] bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-500/35 px-2 py-0.5 rounded font-bold cursor-pointer">
                            Reset T {Math.round(textZoomLevel * 100)}%
                        </button>
                    )}
                </div>

                {/* Quick Page Jump */}
                <form onSubmit={handleJumpPage} className="hidden md:flex items-center gap-1.5 text-xs">
                    <span className="opacity-75">Jump to Page:</span>
                    <input
                        type="text"
                        value={jumpPageInput}
                        onChange={(e) => setJumpPageInput(e.target.value)}
                        className="w-12 px-1.5 py-0.5 rounded border border-white/25 bg-white/10 text-center font-bold text-xs outline-none"
                    />
                    <button type="submit" className="text-[10px] bg-amber-500 text-slate-950 px-2.5 py-1 rounded font-extrabold cursor-pointer">
                        Go
                    </button>
                </form>

                {/* ← Flip Back & Flip Next → Buttons */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                        type="button"
                        disabled={leftDisplayPage <= 1 || loading}
                        onClick={() => triggerPhysicalPageFlip('prev')}
                        className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] sm:text-xs font-bold disabled:opacity-35 transition cursor-pointer">
                        ← <span className="hidden sm:inline">Flip </span>Back
                    </button>
                    <button
                        type="button"
                        disabled={(bookSpreadMode ? rightDisplayPage >= numPages : leftDisplayPage >= numPages) || loading}
                        onClick={() => triggerPhysicalPageFlip('next')}
                        className="px-3 sm:px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] sm:text-xs font-extrabold disabled:opacity-35 transition cursor-pointer shadow">
                        <span className="hidden sm:inline">Flip </span>Next →
                    </button>
                </div>
            </footer>
        </div>
    );
}
window.SecurePdfViewerModal = SecurePdfViewerModal;
const FALLBACK_BOOK_COVER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='400' viewBox='0 0 300 400'><rect width='300' height='400' fill='%230B1325'/><rect x='18' y='18' width='264' height='364' rx='10' fill='none' stroke='%2300A884' stroke-opacity='0.45' stroke-width='2'/><text x='150' y='185' fill='%23ffffff' font-family='Arial,sans-serif' font-size='22' font-weight='bold' text-anchor='middle'>B.JainRx</text><text x='150' y='215' fill='%2334d399' font-family='Arial,sans-serif' font-size='13' text-anchor='middle'>Digital Homeopathy Library</text></svg>";

// ============================================================================
// 10 PROJECT-SPECIFIC BANNERS + FULL 3D BACKGROUND SCENE & SHOWCASE
// ============================================================================
const BJAINRX_HERO_BANNERS = [
    {
        id: 1,
        badge: "Banner 01 • Core Clinical Pillar",
        tag: "Materia Medica",
        titlePrefix: "Authentic",
        titleHighlight: "Materia Medica",
        titleSuffix: "Digital Editions",
        subtitle: "Explore classical and modern remedy pictures, keynotes, and clinical provings with instant rubric & symptom lookup.",
        statLabel: "Verified Remedies",
        statValue: "3,500+",
        accentFrom: "from-emerald-300",
        accentTo: "to-teal-100",
        glowColor: "rgba(0, 168, 132, 0.30)",
        bgImage: "/images/banners/banner-01-materia-medica.jpg",
        sceneMood: "warm-library",
        hudTitle: "Materia Medica & Remedy Matrix",
        hudSub: "3,500+ Verified Remedies • Keynotes & Clinical Provings",
        icon: "fa-pills",
        ctaText: "Explore Materia Medica",
        filterCategory: "Materia Medica",
        actionType: "category"
    },
    {
        id: 2,
        badge: "Banner 02 • Repertorization Engine",
        tag: "Repertory",
        titlePrefix: "Precision",
        titleHighlight: "Repertory & Rubrics",
        titleSuffix: "At Your Fingertips",
        subtitle: "Kent, Synthesis, Boenninghausen, and clinical repertories structured for fast case analysis and accurate prescription.",
        statLabel: "Indexed Rubrics",
        statValue: "1,20,000+",
        accentFrom: "from-amber-200",
        accentTo: "to-yellow-100",
        glowColor: "rgba(212, 175, 55, 0.30)",
        bgImage: "/images/banners/banner-02-repertory.jpg",
        sceneMood: "amber-study",
        hudTitle: "Repertory & Rubric Analyzer",
        hudSub: "1,20,000+ Rubrics • Kent, Synthesis & Boenninghausen",
        icon: "fa-list-check",
        ctaText: "Browse Repertories",
        filterCategory: "Repertory",
        actionType: "category"
    },
    {
        id: 3,
        badge: "Banner 03 • Hahnemannian Foundation",
        tag: "Organon",
        titlePrefix: "Master the",
        titleHighlight: "Organon of Medicine",
        titleSuffix: "& Philosophy",
        subtitle: "Deep-dive into foundational aphorisms, chronic miasms, and constitutional homeopathy curated for students & scholars.",
        statLabel: "Classic Editions",
        statValue: "180+",
        accentFrom: "from-sky-200",
        accentTo: "to-cyan-100",
        glowColor: "rgba(56, 189, 248, 0.28)",
        bgImage: "/images/banners/banner-03-organon.jpg",
        sceneMood: "classic-archive",
        hudTitle: "Organon-Based Medicine",
        hudSub: "Aphorisms, Miasmatic Analysis & Constitutional Philosophy",
        icon: "fa-book-journal-whills",
        ctaText: "Read Organon Titles",
        filterCategory: "Organon",
        actionType: "category"
    },
    {
        id: 4,
        badge: "Banner 04 • Practice & Therapeutics",
        tag: "Clinical",
        titlePrefix: "Evidence-Based",
        titleHighlight: "Clinical Therapeutics",
        titleSuffix: "For Practitioners",
        subtitle: "Practical clinical guides across pediatrics, dermatology, oncology, and acute/chronic case management.",
        statLabel: "Clinical Guides",
        statValue: "950+",
        accentFrom: "from-purple-200",
        accentTo: "to-indigo-100",
        glowColor: "rgba(168, 85, 247, 0.26)",
        bgImage: "/images/banners/banner-04-clinical.jpg",
        sceneMood: "clinical-desk",
        hudTitle: "Clinical Therapeutics Desk",
        hudSub: "950+ Case Guides • Pediatrics, Skin & Chronic Care",
        icon: "fa-stethoscope",
        ctaText: "View Clinical Books",
        filterCategory: "Clinical",
        actionType: "category"
    },
    {
        id: 5,
        badge: "Banner 05 • Potency & Preparation",
        tag: "Pharmacy",
        titlePrefix: "Homoeopathic",
        titleHighlight: "Pharmacy & Potency",
        titleSuffix: "Standards",
        subtitle: "Authentic reference texts on decimal, centesimal, and 50-millesimal scales, drug proving, and pharmacopoeia.",
        statLabel: "Pharmacopoeia Refs",
        statValue: "240+",
        accentFrom: "from-emerald-200",
        accentTo: "to-lime-100",
        glowColor: "rgba(16, 185, 129, 0.28)",
        bgImage: "/images/banners/banner-05-pharmacy.jpg",
        sceneMood: "apothecary-gold",
        hudTitle: "Homoeopathic Pharmacy & Potency",
        hudSub: "240+ References • 50-Millesimal, LM & Pharmacopoeia",
        icon: "fa-vial",
        ctaText: "Explore Pharmacy",
        filterCategory: "Pharmacy",
        actionType: "category"
    },
    {
        id: 6,
        badge: "Banner 06 • Peer-Reviewed Research",
        tag: "Journals",
        titlePrefix: "Academic & Clinical",
        titleHighlight: "Homeopathy Journals",
        titleSuffix: "Latest Issues",
        subtitle: "Stay updated with peer-reviewed research papers, clinical trials, and institutional case reports.",
        statLabel: "Research Archives",
        statValue: "500+",
        accentFrom: "from-fuchsia-200",
        accentTo: "to-pink-100",
        glowColor: "rgba(217, 70, 239, 0.24)",
        bgImage: "/images/banners/banner-06-journals.jpg",
        sceneMood: "research-hall",
        hudTitle: "Peer-Reviewed Research Journals",
        hudSub: "500+ Issues • Clinical Trials & Institutional Papers",
        icon: "fa-newspaper",
        ctaText: "Open Journals",
        filterCategory: "All",
        actionType: "catalog"
    },
    {
        id: 7,
        badge: "Banner 07 • Global Medical Community",
        tag: "60,000+ Doctors",
        titlePrefix: "Trusted by",
        titleHighlight: "60,000+ Homeopaths",
        titleSuffix: "Worldwide Since 1966",
        subtitle: "Powering homeopathic medical colleges, clinics, and independent doctors across 120+ countries.",
        statLabel: "Doctors Network",
        statValue: "60,000+",
        accentFrom: "from-amber-200",
        accentTo: "to-orange-100",
        glowColor: "rgba(245, 158, 11, 0.28)",
        bgImage: "/images/banners/banner-07-doctors.jpg",
        sceneMood: "warm-library",
        hudTitle: "60,000+ Doctors Network",
        hudSub: "Colleges, Clinics & Practitioners Across 120+ Countries",
        icon: "fa-user-doctor",
        ctaText: "Join Practitioner Network",
        filterCategory: "All",
        actionType: "auth"
    },
    {
        id: 8,
        badge: "Banner 08 • Anti-Piracy Security",
        tag: "100% DRM Vault",
        titlePrefix: "Dynamic Watermark &",
        titleHighlight: "3D DRM Reader",
        titleSuffix: "Copyright Shield",
        subtitle: "Every page renders with user-specific watermarks, anti-copy protection, and smooth 3D page-turn physics.",
        statLabel: "Security Grade",
        statValue: "AES + DRM",
        accentFrom: "from-rose-200",
        accentTo: "to-amber-100",
        glowColor: "rgba(244, 63, 94, 0.24)",
        bgImage: "/images/banners/banner-08-drm.jpg",
        sceneMood: "amber-study",
        hudTitle: "Encrypted 3D DRM Vault",
        hudSub: "Dynamic User Watermark • Anti-Piracy Page Protection",
        icon: "fa-shield-halved",
        ctaText: "See How DRM Works",
        filterCategory: "All",
        actionType: "services"
    },
    {
        id: 9,
        badge: "Banner 09 • Seamless Cloud Sync",
        tag: "Auto Page Sync",
        titlePrefix: "Resume Reading",
        titleHighlight: "Across Any Device",
        titleSuffix: "In Real Time",
        subtitle: "Start a chapter on desktop and continue from the exact page on tablet or mobile with cloud progress sync.",
        statLabel: "Sync Accuracy",
        statValue: "99.9%",
        accentFrom: "from-teal-200",
        accentTo: "to-emerald-100",
        glowColor: "rgba(20, 184, 166, 0.28)",
        bgImage: "/images/banners/banner-09-cloud-sync.jpg",
        sceneMood: "classic-archive",
        hudTitle: "Multi-Device Cloud Page Sync",
        hudSub: "Instant Bookmark & Page Sync Across Desktop, Tab & Mobile",
        icon: "fa-cloud-arrow-down",
        ctaText: "Explore Membership Plans",
        filterCategory: "All",
        actionType: "plans"
    },
    {
        id: 10,
        badge: "Banner 10 • Value Bundles & Passes",
        tag: "Curated Bundles",
        titlePrefix: "Save More With",
        titleHighlight: "Clinical Book Bundles",
        titleSuffix: "& Reader Plans",
        subtitle: "Unlock multi-book clinical collections and flexible validity passes tailored for students and clinics.",
        statLabel: "Bundle Savings",
        statValue: "Up to 40%",
        accentFrom: "from-goldAccent",
        accentTo: "to-emerald-100",
        glowColor: "rgba(212, 175, 55, 0.30)",
        bgImage: "/images/banners/banner-10-bundles.jpg",
        sceneMood: "apothecary-gold",
        hudTitle: "Curated Clinical Book Bundles",
        hudSub: "Save Up to 40% With Multi-Title & Validity Passes",
        icon: "fa-layer-group",
        ctaText: "View Plans & Bundles",
        filterCategory: "All",
        actionType: "plans"
    }
];

function Hero3DBannerShowcase({
    storeBooks,
    getBookAuthorName,
    getBookCategoryName,
    handleReadAccess,
    searchQuery,
    setSearchQuery,
    setSelectedCategoryFilter,
    scrollToHomeSection,
    user,
    isAdmin,
    setSelectedRoleInput,
    openAuthModal,
    changeNavState,
    searchFieldMode = 'all',
    setSearchFieldMode,
    selectedCategoryFilter = 'All',
    categoriesList = [],
    extractBookIsbn,
    isListeningVoice = false,
    voiceSearchNotice = '',
    handleToggleVoiceSearch
}) {
    const [activeBannerIdx, setActiveBannerIdx] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [tilt3D, setTilt3D] = useState({ rx: 0, ry: 0, px: 50, py: 50 });

    const totalBanners = BJAINRX_HERO_BANNERS.length;
    const currentBanner = BJAINRX_HERO_BANNERS[activeBannerIdx] || BJAINRX_HERO_BANNERS[0];

    const goNextBanner = useCallback(() => {
        setActiveBannerIdx(prev => (prev + 1) % totalBanners);
    }, [totalBanners]);

    const goPrevBanner = useCallback(() => {
        setActiveBannerIdx(prev => (prev - 1 + totalBanners) % totalBanners);
    }, [totalBanners]);

    useEffect(() => {
        if (isPaused) return;
        const timer = setInterval(() => {
            goNextBanner();
        }, 4500);
        return () => clearInterval(timer);
    }, [isPaused, goNextBanner]);

    const handleStageMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const normX = (e.clientX - rect.left) / rect.width - 0.5;
        const normY = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt3D({
            ry: Number((normX * 10).toFixed(2)),
            rx: Number((-normY * 7).toFixed(2)),
            px: Math.round(((e.clientX - rect.left) / rect.width) * 100),
            py: Math.round(((e.clientY - rect.top) / rect.height) * 100)
        });
    };

    const handleStageMouseLeave = () => {
        setTilt3D({ rx: 0, ry: 0, px: 50, py: 50 });
    };

    const handleBannerCtaClick = (banner) => {
        if (banner.actionType === 'category') {
            setSelectedCategoryFilter(banner.filterCategory);
            scrollToHomeSection('catalog-section');
        } else if (banner.actionType === 'auth') {
            if (!user.isLoggedIn) {
                setSelectedRoleInput('Reader');
                openAuthModal('register');
            } else {
                scrollToHomeSection('catalog-section');
            }
        } else if (banner.actionType === 'services') {
            scrollToHomeSection('services');
        } else if (banner.actionType === 'plans') {
            if (user.isLoggedIn && !isAdmin) changeNavState({ activeTab: 'user-plans' });
            else scrollToHomeSection('plans');
        } else {
            scrollToHomeSection('catalog-section');
        }
    };

    const matchedBook =
        storeBooks.find(b => getBookCategoryName(b).toLowerCase().includes(currentBanner.tag.toLowerCase())) ||
        storeBooks[activeBannerIdx % Math.max(1, storeBooks.length)] ||
        storeBooks[0];

    const featuredCover = matchedBook?.image || matchedBook?.Image || '/images/default-cover.png';
    const featuredTitle = matchedBook?.itemName || matchedBook?.ItemName || "Kent's Lectures on Materia Medica";
    const featuredAuthor = matchedBook ? getBookAuthorName(matchedBook) : 'Dr. James Tyler Kent';
    const featuredCategory = matchedBook ? getBookCategoryName(matchedBook) : currentBanner.tag;
    const featuredPrice = matchedBook?.price !== undefined ? matchedBook.price : (matchedBook?.Price ?? 499);

   
    const slidePalette = [
        'from-[#1b120b]/85 via-[#0b1925]/75 to-[#07111b]/90',
        'from-[#1f1608]/85 via-[#101c24]/75 to-[#08121a]/90',
        'from-[#091b29]/85 via-[#0d2230]/75 to-[#061018]/90',
        'from-[#160f29]/85 via-[#0b1925]/75 to-[#07111b]/90',
        'from-[#09211b]/85 via-[#0d2224]/75 to-[#061213]/90',
        'from-[#240e24]/85 via-[#0e1a28]/75 to-[#07111b]/90',
        'from-[#231507]/85 via-[#0b1925]/75 to-[#07111b]/90',
        'from-[#240d16]/85 via-[#0b1925]/75 to-[#07111b]/90',
        'from-[#082024]/85 via-[#0b1925]/75 to-[#07111b]/90',
        'from-[#1f1807]/85 via-[#0b1925]/75 to-[#07111b]/90'
    ];
    const activeOverlay = slidePalette[activeBannerIdx % slidePalette.length];

    return (
        <section
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => { setIsPaused(false); handleStageMouseLeave(); }}
            onMouseMove={handleStageMouseMove}
            className="text-white relative py-10 sm:py-14 lg:py-16 overflow-hidden border-b border-white/10 hero-3d-stage bg-[#07111b]">

            {/* ================================================================
                FULL-BLEED 10-BANNER AUTO-SCROLLING 3D BACKGROUND LAYER
               ================================================================ */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {BJAINRX_HERO_BANNERS.map((banner, idx) => {
                    const isCurrent = idx === activeBannerIdx;
                    const offsetStep = (idx - activeBannerIdx + totalBanners) % totalBanners;
                    const depthShift = isCurrent ? 1.06 : 1.0 + (offsetStep * 0.015);
                    const panX = ((idx % 5) - 2) * 1.4 - tilt3D.ry * 0.45;
                    const panY = ((idx % 3) - 1) * 1.2 + tilt3D.rx * 0.45;

                    return (
                        <div
                            key={banner.id}
                            style={{
                                opacity: isCurrent ? 0.52 : 0,
                                transform: `translate3d(${panX}%, ${panY}%, 0) scale(${depthShift}) rotateY(${isCurrent ? tilt3D.ry * 0.25 : 0}deg)`
                            }}
                            className="hero-bg-scene-layer absolute inset-0 w-full h-full">
                            <img
                                src={banner.bgImage}
                                alt={banner.hudTitle}
                                onError={(e) => {
                                    // Smooth architectural fallback inside the same 3D scene if custom banner file isn't added yet
                                    e.currentTarget.style.display = 'none';
                                }}
                                className="w-full h-full object-cover object-center"
                            />
                            {/* Rich 3D Architectural Library & Amber Remedy Fallback Canvas */}
                            <div
                                style={{
                                    background: `radial-gradient(circle at ${25 + (idx * 7) % 55}% ${30 + (idx * 9) % 45}%, ${banner.glowColor}, transparent 55%), linear-gradient(135deg, #1b120b 0%, #0d1d2b 48%, #07121b 100%)`
                                }}
                                className="w-full h-full flex items-center justify-between px-6 sm:px-16 opacity-90">
                                {/* Decorative 3D Library Shelves & Floating Holographic Cards */}
                                <div className="hidden md:grid grid-cols-3 gap-4 w-full max-w-5xl mx-auto opacity-30">
                                    <div className="h-44 rounded-2xl border border-amber-200/20 bg-amber-950/30 p-4 flex flex-col justify-between">
                                        <span className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">Classic Shelves</span>
                                        <span className="text-xl font-black text-white/80">1866–2026</span>
                                    </div>
                                    <div className="h-44 rounded-2xl border border-emerald-300/25 bg-emerald-950/30 p-4 flex flex-col justify-between translate-y-4">
                                        <span className="text-[10px] uppercase tracking-widest text-emerald-300 font-bold">{banner.tag}</span>
                                        <span className="text-xl font-black text-white/85">{banner.statValue}</span>
                                    </div>
                                    <div className="h-44 rounded-2xl border border-white/15 bg-slate-900/40 p-4 flex flex-col justify-between">
                                        <span className="text-[10px] uppercase tracking-widest text-slate-300 font-bold">Digital Vault</span>
                                        <span className="text-xl font-black text-white/80">3D Reader</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {/* Contrast-Preserving Gradient & 3D Cursor Spotlight */}
                <div className={`absolute inset-0 bg-gradient-to-r ${activeOverlay}`}></div>
                <div
                    style={{
                        background: `radial-gradient(640px circle at ${tilt3D.px}% ${tilt3D.py}%, ${currentBanner.glowColor}, transparent 68%)`
                    }}
                    className="absolute inset-0 transition-opacity duration-300">
                </div>
            </div>

            {/* ================================================================
                FOREGROUND CONTENT (10-BANNER CONTROLS + 3D HERO + 3D BOOK)
               ================================================================ */}
            <div className="relative z-10 w-full px-4 sm:px-8 lg:px-12">
                {/* TOP BANNER BAR */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3.5 border-b border-white/15">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emeraldPrimary/25 text-emerald-200 border border-emeraldPrimary/40 text-[11px] font-extrabold tracking-wide backdrop-blur-xs">
                            <i className={`fa-solid ${currentBanner.icon} text-goldAccent`}></i>
                            <span>{currentBanner.badge}</span>
                        </span>
                        <span className="hidden sm:inline-block text-[11px] text-slate-300 font-semibold">
                            Scene <strong className="text-white">{activeBannerIdx + 1}</strong> of <strong className="text-white">{totalBanners}</strong> • {currentBanner.hudTitle}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={goPrevBanner}
                            title="Previous Banner"
                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-emeraldPrimary text-white border border-white/20 flex items-center justify-center text-xs transition cursor-pointer">
                            <i className="fa-solid fa-chevron-left"></i>
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsPaused(p => !p)}
                            title={isPaused ? "Resume Auto-Scroll" : "Pause Auto-Scroll"}
                            className="px-2.5 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 border border-white/20 flex items-center gap-1.5 text-[11px] font-bold transition cursor-pointer">
                            <i className={`fa-solid ${isPaused ? 'fa-play text-emeraldPrimary' : 'fa-pause text-goldAccent'}`}></i>
                            <span>{isPaused ? 'Paused' : 'Auto Scroll'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={goNextBanner}
                            title="Next Banner"
                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-emeraldPrimary text-white border border-white/20 flex items-center justify-center text-xs transition cursor-pointer">
                            <i className="fa-solid fa-chevron-right"></i>
                        </button>
                    </div>
                </div>

                {/* MAIN 3D TILTED HERO GRID */}
                <div
                    key={currentBanner.id}
                    style={{
                        transform: `rotateX(${tilt3D.rx}deg) rotateY(${tilt3D.ry}deg)`
                    }}
                    className="hero-banner-3d-card grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

                    {/* LEFT COLUMN: ACTIVE BANNER COPY + SEARCH + CTAs */}
                    <div className="lg:col-span-7 space-y-5 text-center lg:text-left hero-3d-layer-mid">
                        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-black/35 text-slate-100 text-[11px] sm:text-xs font-bold border border-white/20 backdrop-blur-md">
                            <span className="w-2 h-2 rounded-full bg-emeraldPrimary animate-pulse"></span>
                            <span>{currentBanner.hudSub}</span>
                        </div>

                        <h1 className="text-3xl sm:text-5xl xl:text-[3.45rem] font-extrabold tracking-tight leading-[1.12] drop-shadow-lg">
                            {currentBanner.titlePrefix}{' '}
                            <span className={`text-transparent bg-clip-text bg-gradient-to-r ${currentBanner.accentFrom} ${currentBanner.accentTo}`}>
                                {currentBanner.titleHighlight}
                            </span>{' '}
                            <br className="hidden sm:block" />
                            <span className="text-white">{currentBanner.titleSuffix}</span>
                        </h1>

                        <p className="text-slate-200 text-sm sm:text-base font-normal max-w-2xl leading-relaxed mx-auto lg:mx-0 drop-shadow">
                            {currentBanner.subtitle}
                        </p>

                        {/* Universal Hero Search Bar (Book Name / ISBN / Category + Voice Search) */}
                        <div className="max-w-2xl mx-auto lg:mx-0 text-left space-y-2 relative z-30">
                            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5">
                                {[
                                    { id: 'all', label: 'All', icon: 'fa-sparkles' },
                                    { id: 'title', label: 'Book Name', icon: 'fa-book' },
                                    { id: 'isbn', label: 'ISBN No.', icon: 'fa-barcode' },
                                    { id: 'category', label: 'Category', icon: 'fa-tags' }
                                ].map(m => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setSearchFieldMode && setSearchFieldMode(m.id)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer border ${searchFieldMode === m.id
                                            ? 'bg-emeraldPrimary text-white border-emeraldPrimary'
                                            : 'bg-black/40 text-slate-200 border-white/15 hover:bg-black/60'}`}>
                                        <i className={`fa-solid ${m.icon} text-[10px]`}></i>
                                        <span>{m.label}</span>
                                    </button>
                                ))}

                                <select
                                    aria-label="Category filter"
                                    value={selectedCategoryFilter || 'All'}
                                    onChange={(e) => setSelectedCategoryFilter && setSelectedCategoryFilter(e.target.value)}
                                    className="bg-black/55 text-white border border-white/20 rounded-lg px-2.5 py-1 text-[11px] font-bold outline-none focus:border-emeraldPrimary cursor-pointer">
                                    <option value="All" className="bg-slate-900 text-white">All Categories</option>
                                    {(Array.isArray(categoriesList) && categoriesList.length > 0
                                        ? categoriesList.map(c => c.categoryName || c.name).filter(Boolean)
                                        : ['Materia Medica', 'Repertory', 'Organon', 'Clinical', 'Pharmacy']
                                    ).map(catName => (
                                        <option key={catName} value={catName} className="bg-slate-900 text-white">
                                            {catName}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex items-center bg-black/50 backdrop-blur-md border border-white/25 focus-within:border-emeraldPrimary rounded-2xl p-1.5 shadow-2xl transition-all gap-1">
                                <div className="pl-3 pr-1.5 text-emeraldPrimary shrink-0">
                                    <i className="fa-solid fa-magnifying-glass text-sm"></i>
                                </div>
                                <input
                                    type="text"
                                    value={searchQuery || ''}
                                    onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            scrollToHomeSection('catalog-section');
                                        }
                                    }}
                                    placeholder={
                                        searchFieldMode === 'isbn'
                                            ? 'Search by ISBN number or book code...'
                                            : searchFieldMode === 'category'
                                                ? 'Search by category (Materia Medica, Repertory, Clinical...)'
                                                : searchFieldMode === 'title'
                                                    ? 'Search by book name or author...'
                                                    : 'Search by book name, author, ISBN, or category...'
                                    }
                                    className="w-full min-w-0 bg-transparent text-white placeholder-slate-300 text-xs sm:text-sm py-2 px-1.5 outline-none"
                                />

                                {(searchQuery || (selectedCategoryFilter && selectedCategoryFilter !== 'All')) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (setSearchQuery) setSearchQuery('');
                                            if (setSelectedCategoryFilter) setSelectedCategoryFilter('All');
                                            if (setSearchFieldMode) setSearchFieldMode('all');
                                        }}
                                        title="Clear Search"
                                        className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center text-xs shrink-0 cursor-pointer">
                                        <i className="fa-solid fa-xmark"></i>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => handleToggleVoiceSearch && handleToggleVoiceSearch()}
                                    title={isListeningVoice ? 'Stop Voice Search' : 'Voice Search'}
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs shrink-0 cursor-pointer transition border ${isListeningVoice
                                        ? 'bg-rose-600 text-white border-rose-400 animate-pulse'
                                        : 'bg-white/10 hover:bg-white/20 text-emerald-300 border-white/15'}`}>
                                    <i className={`fa-solid ${isListeningVoice ? 'fa-microphone-lines' : 'fa-microphone'}`}></i>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => scrollToHomeSection('catalog-section')}
                                    className="bg-emeraldPrimary hover:bg-emeraldHover text-white font-bold text-xs px-4 sm:px-5 py-2.5 rounded-xl transition shrink-0 cursor-pointer shadow-md">
                                    Search
                                </button>
                            </div>

                            {voiceSearchNotice && (
                                <p className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                                    <i className="fa-solid fa-microphone"></i>
                                    <span>{voiceSearchNotice}</span>
                                </p>
                            )}
                        </div>

                        {/* Primary & Secondary Action Buttons */}
                        <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-3 pt-1 hero-3d-layer-front">
                            <button
                                type="button"
                                onClick={() => handleBannerCtaClick(currentBanner)}
                                className="bg-emeraldPrimary hover:bg-emeraldHover text-white font-bold px-6 py-3.5 rounded-xl transition shadow-lg shadow-emeraldPrimary/35 flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer">
                                <i className={`fa-solid ${currentBanner.icon}`}></i>
                                <span>{currentBanner.ctaText}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    if (!user.isLoggedIn) {
                                        setSelectedRoleInput('Author');
                                        openAuthModal('register');
                                    } else if (isAdmin) {
                                        changeNavState({ activeTab: 'admin' });
                                    } else {
                                        changeNavState({ activeTab: 'user-plans' });
                                    }
                                }}
                                className="bg-black/40 hover:bg-black/60 text-white font-bold px-6 py-3.5 rounded-xl border border-white/25 transition flex items-center justify-center space-x-2 text-xs sm:text-sm backdrop-blur-md cursor-pointer">
                                <i className={`fa-solid ${isAdmin ? 'fa-sliders' : 'fa-crown'} text-goldAccent`}></i>
                                <span>{isAdmin ? 'Open Admin Console' : 'View Membership Plans'}</span>
                            </button>
                        </div>

                        {/* Trust Metrics Strip */}
                        <div className="grid grid-cols-3 gap-3 sm:gap-6 text-center lg:text-left pt-4 border-t border-white/15">
                            <div>
                                <h4 className="text-lg sm:text-2xl font-black text-emerald-300">{currentBanner.statValue}</h4>
                                <p className="text-[11px] sm:text-xs text-slate-300 font-medium">{currentBanner.statLabel}</p>
                            </div>
                            <div>
                                <h4 className="text-lg sm:text-2xl font-black text-white">60,000+</h4>
                                <p className="text-[11px] sm:text-xs text-slate-300 font-medium">Active Doctors</p>
                            </div>
                            <div>
                                <h4 className="text-lg sm:text-2xl font-black text-white">100%</h4>
                                <p className="text-[11px] sm:text-xs text-slate-300 font-medium">DRM Protected</p>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN: 3D FLOATING HARDCOVER EDITION MODEL */}
                    <div className="lg:col-span-5 flex justify-center hero-3d-layer-front">
                        <div className="bg-navyDeep/85 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border border-white/20 shadow-2xl w-full max-w-md relative">
                            <div className="absolute -top-3.5 right-5 bg-gradient-to-r from-goldAccent to-amber-300 text-navyDark font-black text-[11px] px-3.5 py-1 rounded-full shadow-lg flex items-center gap-1.5">
                                <i className="fa-solid fa-cube text-[10px]"></i>
                                <span>3D Model #{activeBannerIdx + 1}</span>
                            </div>

                            <div className="mb-3.5">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                                    {featuredCategory}
                                </span>
                                <h3 className="text-white font-extrabold text-base sm:text-lg leading-snug line-clamp-1 mt-0.5" title={featuredTitle}>
                                    {featuredTitle}
                                </h3>
                                <p className="text-slate-300 text-xs mt-0.5">
                                    by <span className="text-white font-semibold">{featuredAuthor}</span>
                                </p>
                            </div>

                            <div
                                onMouseMove={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const x = (e.clientX - rect.left) / rect.width - 0.5;
                                    const y = (e.clientY - rect.top) / rect.height - 0.5;
                                    const stage = e.currentTarget.querySelector('.book-3d-stage');
                                    if (stage) {
                                        stage.classList.remove('animate-book-3d-float');
                                        stage.style.transform = `rotateY(${x * 38}deg) rotateX(${-y * 28}deg) scale3d(1.07, 1.07, 1.07)`;
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    const stage = e.currentTarget.querySelector('.book-3d-stage');
                                    if (stage) {
                                        stage.style.transform = '';
                                        stage.classList.add('animate-book-3d-float');
                                    }
                                }}
                                onClick={() => matchedBook ? handleReadAccess(matchedBook) : scrollToHomeSection('catalog-section')}
                                className="relative h-64 sm:h-72 rounded-2xl overflow-hidden mb-4 bg-gradient-to-br from-slate-950/90 via-[#0d233a]/85 to-amber-950/50 border border-white/15 flex items-center justify-center p-6 cursor-pointer group perspective-1200">

                                <div className="absolute w-44 h-44 rounded-full bg-emeraldPrimary/25 blur-2xl pointer-events-none"></div>

                                <div className="book-3d-stage animate-book-3d-float relative z-10 h-48 sm:h-52 flex items-center justify-center">
                                    <div className="book-3d-spine"></div>
                                    <img
                                        src={featuredCover}
                                        alt={featuredTitle}
                                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_BOOK_COVER; }}
                                        className="h-full w-auto max-w-[170px] object-contain rounded-r-md shadow-[0_22px_40px_rgba(0,0,0,0.85)] border border-white/20 bg-slate-800"
                                    />
                                    <div className="book-3d-pages"></div>
                                </div>

                                <span className="absolute top-3 left-3 z-20 bg-black/50 backdrop-blur-xs text-slate-100 border border-white/20 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                                    <i className="fa-solid fa-arrows-up-down-left-right text-emerald-300"></i> Drag / Hover 3D
                                </span>

                                <span className="absolute bottom-3 right-3 z-20 bg-navyDark/95 backdrop-blur-xs text-white border border-white/20 text-xs font-black px-3 py-1 rounded-lg shadow">
                                    ₹{Number(featuredPrice).toLocaleString('en-IN')}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => matchedBook ? handleReadAccess(matchedBook) : scrollToHomeSection('catalog-section')}
                                className="w-full bg-emeraldPrimary hover:bg-emeraldHover text-white font-bold py-3 rounded-xl transition text-xs flex items-center justify-center space-x-2 shadow-lg shadow-emeraldPrimary/30 cursor-pointer">
                                <span>{matchedBook ? 'Read Edition Now' : 'Browse Complete Catalog'}</span>
                                <i className="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                </div>

                {/* BOTTOM 10-BANNER SELECTOR STRIP & AUTO-SCROLL PROGRESS BAR */}
                <div className="mt-8 pt-4 border-t border-white/15 space-y-2.5">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {BJAINRX_HERO_BANNERS.map((b, idx) => {
                            const active = idx === activeBannerIdx;
                            return (
                                <button
                                    key={b.id}
                                    type="button"
                                    onClick={() => setActiveBannerIdx(idx)}
                                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 border ${active
                                        ? 'bg-emeraldPrimary text-white border-emeraldPrimary shadow-md shadow-emeraldPrimary/30'
                                        : 'bg-black/35 text-slate-200 border-white/15 hover:bg-black/55 hover:text-white'}`}>
                                    <span className="opacity-75 font-mono text-[10px]">{String(idx + 1).padStart(2, '0')}</span>
                                    <span>{b.tag}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
                        <div
                            key={`${activeBannerIdx}-${isPaused}`}
                            className={`h-full bg-gradient-to-r from-emeraldPrimary via-teal-300 to-goldAccent ${isPaused ? 'banner-progress-paused w-1/2' : 'banner-progress-bar'}`}>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

// ----------------------------------------------------------------------
// MAIN APPLICATION COMPONENT WITH INTERNAL BROWSER HISTORY ROUTER
// ----------------------------------------------------------------------
function App() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
    
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isAnnualBilling, setIsAnnualBilling] = useState(false);
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [authMode, setAuthMode] = useState('login');

    const [profileDropdown, setProfileDropdown] = useState(false);
    const [activeTab, setActiveTab] = useState('store');

    const [searchFieldMode, setSearchFieldMode] = useState('all'); // 'all' | 'title' | 'isbn' | 'category'
    const [isListeningVoice, setIsListeningVoice] = useState(false);
    const [voiceSearchNotice, setVoiceSearchNotice] = useState('');
    const voiceRecognitionRef = useRef(null);
    const [remoteIsbnMap, setRemoteIsbnMap] = useState({});
    const extractBookIsbn = useCallback((book) => {
        if (!book || typeof book !== 'object') return '';

        const keys = [
            'ISBN', 'isbn', 'Isbn',
            'isbn13', 'ISBN13', 'isbn10', 'ISBN10',
            'ItemNo', 'itemNo', 'itemCode', 'ItemCode'
        ];

        for (const k of keys) {
            const val = book[k];
            if (val !== undefined && val !== null && String(val).trim() !== '') {
                return String(val).trim();
            }
        }

        if (book.raw && typeof book.raw === 'object') {
            for (const k of keys) {
                const val = book.raw[k];
                if (val !== undefined && val !== null && String(val).trim() !== '') {
                    return String(val).trim();
                }
            }
        }

        const bookId = String(book?.id || book?.Id || book?.raw?.id || book?.raw?.Id || '').trim();
        if (
            bookId &&
            typeof remoteIsbnMap !== 'undefined' &&
            remoteIsbnMap &&
            remoteIsbnMap[bookId]
        ) {
            return String(remoteIsbnMap[bookId]).trim();
        }

        return '';
    }, [typeof remoteIsbnMap !== 'undefined' ? remoteIsbnMap : null]);


    const handleToggleVoiceSearch = useCallback(() => {
        const SpeechRecognitionAPI =
            typeof window !== 'undefined' &&
            (window.SpeechRecognition || window.webkitSpeechRecognition);

        if (!SpeechRecognitionAPI) {
            setVoiceSearchNotice('Voice search is not supported in this browser. Type book name, ISBN, or category.');
            return;
        }

        if (isListeningVoice && voiceRecognitionRef.current) {
            try { voiceRecognitionRef.current.stop(); } catch (err) { }
            setIsListeningVoice(false);
            setVoiceSearchNotice('');
            return;
        }

        try {
            const recognition = new SpeechRecognitionAPI();
            recognition.lang = 'en-IN';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;
            voiceRecognitionRef.current = recognition;

            setIsListeningVoice(true);
            setVoiceSearchNotice('Listening... Bolkar book name, ISBN ya category batayein');

            recognition.onresult = (event) => {
                const spoken = (event?.results?.[0]?.[0]?.transcript || '').trim();
                if (spoken) {
                    setSearchQuery(spoken);
                    setVoiceSearchNotice(`Voice search: "${spoken}"`);
                    if (activeTab !== 'store') changeNavState({ activeTab: 'store' });
                }
            };

            recognition.onerror = (event) => {
                const code = event?.error || '';
                if (code === 'not-allowed') {
                    setVoiceSearchNotice('Mic permission blocked. Browser mein microphone allow karein.');
                } else if (code === 'no-speech') {
                    setVoiceSearchNotice('Koi aawaz nahi suni gayi. Dobara mic button dabayein.');
                } else {
                    setVoiceSearchNotice('Voice search abhi available nahi hai. Text search use karein.');
                }
            };

            recognition.onend = () => {
                setIsListeningVoice(false);
                voiceRecognitionRef.current = null;
            };

            recognition.start();
        } catch (err) {
            setIsListeningVoice(false);
            setVoiceSearchNotice('Voice search start nahi ho paaya.');
        }
    }, [isListeningVoice, activeTab]);

    useEffect(() => {
        return () => {
            try {
                if (voiceRecognitionRef.current) voiceRecognitionRef.current.stop();
            } catch (err) { }
        };
    }, []);
    const [forceProfileOnboarding, setForceProfileOnboarding] = useState(false);

    const [masterDropdownOpen, setMasterDropdownOpen] = useState(false);
    const [selectedMaster, setSelectedMaster] = useState('items');
    const [adminSidebarOpen, setAdminSidebarOpen] = useState(false);
    const [adminSearchTerm, setAdminSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

  
    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (!e.target.closest('[data-dropdown-container]')) {
                setProfileDropdown(false);
                setMasterDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('touchstart', handleOutsideClick);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
        };
    }, []);

    const [bookPageMode, setBookPageMode] = useState('list');
    const [authorPageMode, setAuthorPageMode] = useState('list');
    const [categoryPageMode, setCategoryPageMode] = useState('list');
    const [languagePageMode, setLanguagePageMode] = useState('list');
    const [planPageMode, setPlanPageMode] = useState('list');

    const [selectedMasterIds, setSelectedMasterIds] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);

    const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
    const [showAddLanguageModal, setShowAddLanguageModal] = useState(false);
    const [showAddAuthorModal, setShowAddAuthorModal] = useState(false);
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);

    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const [deleteConfirmModal, setDeleteConfirmModal] = useState({
        show: false,
        id: null,
        ids: [],
        title: '',
        type: ''
    });

    const [quickCategoryName, setQuickCategoryName] = useState('');
    const [quickCategoryCode, setQuickCategoryCode] = useState('');
    const [quickLanguageName, setQuickLanguageName] = useState('');
    const [quickAuthorName, setQuickAuthorName] = useState('');

    const [rowsPerPage, setRowsPerPage] = useState(10);
    useEffect(() => {
        setCurrentPage(1);
        setAdminSearchTerm('');
    }, [selectedMaster, rowsPerPage]);
    const [visibleColumns, setVisibleColumns] = useState({
        col1: true,
        col2: true,
        col3: true
    });

    const [categoriesList, setCategoriesList] = useState([]);
    const [customersList, setCustomersList] = useState([]);
    const [authorsList, setAuthorsList] = useState([]);
    const [vendorsList, setVendorsList] = useState([]);
    const [languagesList, setLanguagesList] = useState([]);
    const [keywordsList, setKeywordsList] = useState([]);
    const [plansList, setPlansList] = useState([]);
    const [storeBooks, setStoreBooks] = useState([]);
    
    useEffect(() => {
        const qTrim = String(searchQuery || '').trim();
        if (!qTrim || searchFieldMode !== 'isbn') return;
        if (!Array.isArray(storeBooks) || storeBooks.length === 0) return;

        const hasAnyIsbn = storeBooks.some(b => Boolean(extractBookIsbn(b)));
        if (hasAnyIsbn) return;

        let cancelled = false;
        const fetchMissingIsbns = async () => {
            const targets = storeBooks.slice(0, 25);
            const updates = {};

            await Promise.allSettled(
                targets.map(async (b) => {
                    const id = String(b?.id || b?.Id || b?.raw?.id || b?.raw?.Id || '').trim();
                    if (!id || remoteIsbnMap[id]) return;

                    const endpoints = [
                        `/api/single-book/book-preview/${encodeURIComponent(id)}`,
                        `/api/author/book/${encodeURIComponent(id)}`
                    ];

                    for (const url of endpoints) {
                        try {
                            const res = await fetch(url);
                            if (res.ok) {
                                const data = typeof window.safeJsonParse === 'function'
                                    ? await window.safeJsonParse(res)
                                    : await res.json();
                                const foundIsbn = String(data?.isbn || data?.ISBN || data?.Isbn || '').trim();
                                if (foundIsbn) {
                                    updates[id] = foundIsbn;
                                    break;
                                }
                            }
                        } catch (e) { }
                    }
                })
            );

            if (!cancelled && Object.keys(updates).length > 0) {
                setRemoteIsbnMap(prev => ({ ...prev, ...updates }));
            }
        };

        fetchMissingIsbns();
        return () => { cancelled = true; };
    }, [searchQuery, searchFieldMode, storeBooks, extractBookIsbn, remoteIsbnMap]);
    const [storeJournals, setStoreJournals] = useState([]);
    const [contactMessages, setContactMessages] = useState([]);
    const [contactForm, setContactForm] = useState({
        senderName: '',
        emailAddress: '',
        inquiryCategory: 'Reader Subscription Assistance',
        messageText: ''
    });
    const [sendingContact, setSendingContact] = useState(false);
    const [myAuthorBooks, setMyAuthorBooks] = useState([]);
    const [loadingBooks, setLoadingBooks] = useState(false);

    const [editingPlan, setEditingPlan] = useState(null);
    const [editingAuthor, setEditingAuthor] = useState(null);
    const [editingCategory, setEditingCategory] = useState(null);
    const [editingLanguage, setEditingLanguage] = useState(null);

    const [editingKeyword, setEditingKeyword] = useState(null);
    const [editKwName, setEditKwName] = useState('');
    const [editKwDesc, setEditKwDesc] = useState('');
    const [isUpdatingKeyword, setIsUpdatingKeyword] = useState(false);

    const [editingCustomer, setEditingCustomer] = useState(null);
    const [editCustName, setEditCustName] = useState('');
    const [editCustMobile, setEditCustMobile] = useState('');
    const [editCustEmail, setEditCustEmail] = useState('');
    const [editCustAddress, setEditCustAddress] = useState('');
    const [isUpdatingCustomer, setIsUpdatingCustomer] = useState(false);
    const [singleBookCheckoutModal, setSingleBookCheckoutModal] = useState(null);
    const [singleBookPreviewData, setSingleBookPreviewData] = useState(null);
    const [isLoadingBookPreview, setIsLoadingBookPreview] = useState(false);
    const [suggestedBundlesForBook, setSuggestedBundlesForBook] = useState([]);
    const [expandedBundleId, setExpandedBundleId] = useState(null);
    const [selectedAccessDays, setSelectedAccessDays] = useState(365);
    const [isPurchasingSingleBook, setIsPurchasingSingleBook] = useState(false);

    const handleOpenSingleBookCheckoutWithSuggestion = async (bookObj) => {
        setSingleBookCheckoutModal(bookObj);
        setSingleBookPreviewData(null);
        setSuggestedBundlesForBook([]);
        setSelectedAccessDays(365);

        const targetId = bookObj?.id || bookObj?.Id;
        if (!targetId) return;

        setIsLoadingBookPreview(true);
        try {
            const res = await fetch(`/api/single-book/book-preview/${targetId}`);
            if (res.ok) {
                const details = await window.safeJsonParse(res);
                setSingleBookPreviewData(details);
                setSuggestedBundlesForBook(Array.isArray(details.matchingBundles) ? details.matchingBundles : []);
            }
        } catch (err) {
            console.warn("Book preview fetch warning:", err);
        } finally {
            setIsLoadingBookPreview(false);
        }
    };
    const startSingleBookCheckoutFlow = () => {
        if (!singleBookCheckoutModal) return;
        const bk = singleBookPreviewData?.book || singleBookCheckoutModal;
        const bookId = bk.id || bk.Id || singleBookCheckoutModal.id || singleBookCheckoutModal.Id;
        const title = bk.itemName || bk.ItemName || bk.title || 'Single Book';
        const price = Number(bk.price ?? bk.Price ?? 0);

        setCheckoutContext({
            type: 'single-book',
            validityDays: selectedAccessDays,
            item: {
                id: bookId,
                planName: `Single Book: ${title}`,
                price: price,
                validityInDays: selectedAccessDays,
                billingPeriod: `${selectedAccessDays} Days Access`,
                raw: { ...bk, bookId, validityDays: selectedAccessDays }
            }
        });
        setSelectedCheckoutPlan({
            id: bookId,
            planName: `Single Book: ${title}`,
            price: price,
            validityInDays: selectedAccessDays,
            billingPeriod: `${selectedAccessDays} Days Access`
        });
        setSingleBookCheckoutModal(null);
        changeNavState({ activeTab: 'subscription-checkout' });
    };
    const startBundleCheckoutFlow = (bundleObj) => {
        if (!bundleObj) return;
        const bId = bundleObj.bundleId || bundleObj.id || bundleObj.Id;
        const bName = bundleObj.bundleName || bundleObj.BundleName || 'Book Bundle';
        const bPrice = Number(bundleObj.finalPrice ?? bundleObj.FinalPrice ?? bundleObj.price ?? 0);
        const currentBookId = singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id || null;

        setCheckoutContext({
            type: 'bundle',
            validityDays: selectedAccessDays,
            item: {
                id: bId,
                planName: `Bundle: ${bName}`,
                price: bPrice,
                validityInDays: selectedAccessDays,
                billingPeriod: `${selectedAccessDays} Days Access`,
                raw: { ...bundleObj, bundleId: bId, currentBookId, validityDays: selectedAccessDays }
            }
        });
        setSelectedCheckoutPlan({
            id: bId,
            planName: `Bundle: ${bName}`,
            price: bPrice,
            validityInDays: selectedAccessDays,
            billingPeriod: `${selectedAccessDays} Days Access`
        });
        setSingleBookCheckoutModal(null);
        changeNavState({ activeTab: 'subscription-checkout' });
    };
    const handleConfirmSingleBookPurchase = async () => {
        if (!singleBookCheckoutModal) return;
        const targetId = singleBookCheckoutModal.id || singleBookCheckoutModal.Id;
        if (!targetId) return;

        setIsPurchasingSingleBook(true);
        try {
            const res = await fetch('/api/single-book/purchase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookId: targetId,
                    validityDays: selectedAccessDays
                })
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) {
                triggerToast(data.message);
                const bookToOpen = singleBookCheckoutModal;
                setSingleBookCheckoutModal(null);
                setSingleBookPreviewData(null);
                setSuggestedBundlesForBook([]);
                saveReadingProgressToBackend(bookToOpen, 1);
                window.history.pushState({ modal: 'reader' }, '');
                setSelectedBookForDrm(bookToOpen);
            } else {
                triggerToast(data.message || "Purchase failed.", "error");
            }
        } catch (err) {
            triggerToast("Error: " + err.message, "error");
        } finally {
            setIsPurchasingSingleBook(false);
        }
    };

    const [purchasingBundleId, setPurchasingBundleId] = useState(null);

    const handleConfirmBundlePurchaseFromBook = async (bundleObj) => {
        if (!bundleObj || !bundleObj.bundleId) return;
        const currentBookId = singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id || null;

        setPurchasingBundleId(bundleObj.bundleId);
        try {
            const res = await fetch('/api/single-book/purchase-bundle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bundleId: bundleObj.bundleId,
                    currentBookId: currentBookId,
                    validityDays: selectedAccessDays
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) {
                triggerToast(data.message);
                const bookToOpen = singleBookCheckoutModal;
                setSingleBookCheckoutModal(null);
                setSingleBookPreviewData(null);
                setSuggestedBundlesForBook([]);
                setExpandedBundleId(null);

                if (bookToOpen) {
                    saveReadingProgressToBackend(bookToOpen, 1);
                    window.history.pushState({ modal: 'reader' }, '');
                    setSelectedBookForDrm(bookToOpen);
                }
            } else {
                triggerToast(data.message || "Bundle purchase failed.", "error");
            }
        } catch (err) {
            triggerToast("Error: " + err.message, "error");
        } finally {
            setPurchasingBundleId(null);
        }
    };

    const [viewingCustomerFullProfile, setViewingCustomerFullProfile] = useState(null);
    const [selectedCustomerForProfile, setSelectedCustomerForProfile] = useState(null);
    const [isLoadingCustomerFullProfile, setIsLoadingCustomerFullProfile] = useState(false);

    const handleOpenCustomerFullProfile = async (custRaw) => {
        const targetId = custRaw?.id || custRaw?.Id || custRaw?.custId || custRaw?.CustId;
        if (!targetId) {
            triggerToast("Customer ID nahi mili.", "error");
            return;
        }

        setIsLoadingCustomerFullProfile(true);
        try {
            const res = await fetch(`/api/admin/admin/customer-full-profile/${encodeURIComponent(targetId)}`);
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setViewingCustomerFullProfile(data);
            } else {
                triggerToast("Customer ki full profile load nahi ho payi.", "error");
            }
        } catch (err) {
            triggerToast("Error loading profile: " + err.message, "error");
        } finally {
            setIsLoadingCustomerFullProfile(false);
        }
    };
    const handleOpenCustomerProfileView = (item) => {
        const rawObj = item?.raw || item || {};
        setSelectedCustomerForProfile(rawObj);
    };

    const [editingBook, setEditingBook] = useState(null);

    const [kwNameInput, setKwNameInput] = useState('');
    const [kwDescInput, setKwDescInput] = useState('');

    const [custNameInput, setCustNameInput] = useState('');
    const [custMobileInput, setCustMobileInput] = useState('');
    const [custEmailInput, setCustEmailInput] = useState('');
    const [custAddressInput, setCustAddressInput] = useState('');

    const [selectedBookForDrm, setSelectedBookForDrm] = useState(null);
    const [selectedCheckoutPlan, setSelectedCheckoutPlan] = useState(null);
    const [checkoutContext, setCheckoutContext] = useState({
        type: 'plan', // 'plan' | 'single-book' | 'bundle'
        item: null,
        validityDays: 365
    });
    const [pendingBookForPlan, setPendingBookForPlan] = useState(null);
    const [hasEverPurchasedPlan, setHasEverPurchasedPlan] = useState(false);

    const checkUserPlanHistory = async () => {
        try {
            const [statusRes, memberRes] = await Promise.allSettled([
                fetch('/api/plan/my-subscription-status'),
                fetch('/api/plan/my-profile-membership')
            ]);

            if (statusRes.status === 'fulfilled' && statusRes.value.ok) {
                const statusData = await window.safeJsonParse(statusRes.value);
                if (statusData?.hasActivePlan) {
                    setHasEverPurchasedPlan(true);
                    return true;
                }
            }

            if (memberRes.status === 'fulfilled' && memberRes.value.ok) {
                const memberData = await window.safeJsonParse(memberRes.value);
                if (Array.isArray(memberData?.plans) && memberData.plans.length > 0) {
                    setHasEverPurchasedPlan(true);
                    return true;
                }
            }
        } catch (err) {
            console.warn("Plan history check warning:", err);
        }
        return false;
    };

    const checkBookOwnership = async (targetBookId) => {
        if (!targetBookId) return false;
        const cleanTarget = String(targetBookId).toLowerCase().trim();

        try {
            const [accessRes, memberRes] = await Promise.allSettled([
                fetch(`/api/single-book/check-access/${encodeURIComponent(targetBookId)}`),
                fetch('/api/plan/my-profile-membership')
            ]);

            if (accessRes.status === 'fulfilled' && accessRes.value.ok) {
                const accessData = await window.safeJsonParse(accessRes.value);
                if (accessData?.hasAccess === true) return true;
            }

            if (memberRes.status === 'fulfilled' && memberRes.value.ok) {
                const memberData = await window.safeJsonParse(memberRes.value);

                if (Array.isArray(memberData?.plans)) {
                    for (const plan of memberData.plans) {
                        if (plan.isActive === false) continue;
                        const planBooks = Array.isArray(plan.books) ? plan.books : [];
                        if (planBooks.some(b => String(b.id || b.bookId || '').toLowerCase().trim() === cleanTarget)) {
                            return true;
                        }
                    }
                }

                if (Array.isArray(memberData?.bundles)) {
                    for (const bundle of memberData.bundles) {
                        const bundleBooks = Array.isArray(bundle.books) ? bundle.books : [];
                        if (bundleBooks.some(b => String(b.id || b.bookId || '').toLowerCase().trim() === cleanTarget)) {
                            return true;
                        }
                    }
                }
            }
        } catch (e) {
            console.warn("Ownership check warning:", e);
        }

        return false;
    };

    const [user, setUser] = useState({
        isLoggedIn: false,
        fullName: '',
        email: '',
        role: ''
    });

    const [emailInput, setEmailInput] = useState('');
    const [passwordInput, setPasswordInput] = useState('');
    const [fullNameInput, setFullNameInput] = useState('');
    const [selectedRoleInput, setSelectedRoleInput] = useState('Author');

    const [forgotEmailInput, setForgotEmailInput] = useState('');
    const [newPasswordInput, setNewPasswordInput] = useState('');
    const [confirmPasswordInput, setConfirmPasswordInput] = useState('');

    const [authError, setAuthError] = useState('');
    const [authSuccessMsg, setAuthSuccessMsg] = useState('');
    const [authLoading, setAuthLoading] = useState(false);

    const saveReadingProgressToBackend = (bookObj, pageNum = 1) => {
        if (!bookObj) return;
        if (bookObj.itemType === 'Journal' || (bookObj.streamUrl && bookObj.streamUrl.includes('/journal/'))) return;

        const targetBookId = bookObj.id || bookObj.Id || bookObj.bookId || bookObj.itemNo;
        const totalPg = bookObj.noOfPages || bookObj.NoOfPages || 100;

        if (!targetBookId) return;

        fetch('/Reader/api/save-progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                bookId: targetBookId,
                lastReadPage: pageNum,
                totalPages: totalPg
            })
        })
            .then(res => res.ok ? window.safeJsonParse(res) : fetch('/api/reader/save-progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookId: targetBookId,
                    lastReadPage: pageNum,
                    totalPages: totalPg
                })
            }))
            .catch(err => console.warn("Auto save progress skipped:", err));
    };

    useEffect(() => {
        window.history.replaceState({ page: 'home', activeTab: 'store' }, '');

        const handlePopState = (event) => {
            if (isAuthOpen) {
                setIsAuthOpen(false);
                if (activeTab === 'auth') setActiveTab('store');
                return;
            }
            if (selectedBookForDrm) {
                setSelectedBookForDrm(null);
                return;
            }
            if (deleteConfirmModal.show) {
                setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' });
                return;
            }
            if (showAddModal || showAddCategoryModal || showAddLanguageModal || showAddAuthorModal) {
                setShowAddModal(false);
                setShowAddCategoryModal(false);
                setShowAddLanguageModal(false);
                setShowAddAuthorModal(false);
                return;
            }

            if (event.state) {
                if (event.state.activeTab !== undefined) setActiveTab(event.state.activeTab);
                if (event.state.selectedMaster !== undefined) setSelectedMaster(event.state.selectedMaster);
                if (event.state.bookPageMode !== undefined) setBookPageMode(event.state.bookPageMode);
                if (event.state.authorPageMode !== undefined) setAuthorPageMode(event.state.authorPageMode);
                if (event.state.categoryPageMode !== undefined) setCategoryPageMode(event.state.categoryPageMode);
                if (event.state.languagePageMode !== undefined) setLanguagePageMode(event.state.languagePageMode);
                if (event.state.planPageMode !== undefined) setPlanPageMode(event.state.planPageMode);
            } else {
                setActiveTab('store');
                setBookPageMode('list');
                setAuthorPageMode('list');
                setCategoryPageMode('list');
                setLanguagePageMode('list');
                setPlanPageMode('list');
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [isAuthOpen, selectedBookForDrm, deleteConfirmModal.show, showAddModal, showAddCategoryModal, showAddLanguageModal, showAddAuthorModal]);

    const changeNavState = (newState) => {
        const updatedState = {
            activeTab,
            selectedMaster,
            bookPageMode,
            authorPageMode,
            categoryPageMode,
            languagePageMode,
            planPageMode,
            ...newState
        };

        window.history.pushState(updatedState, '');

        if (newState.activeTab !== undefined) setActiveTab(newState.activeTab);
        if (newState.selectedMaster !== undefined) setSelectedMaster(newState.selectedMaster);
        if (newState.bookPageMode !== undefined) setBookPageMode(newState.bookPageMode);
        if (newState.authorPageMode !== undefined) setAuthorPageMode(newState.authorPageMode);
        if (newState.categoryPageMode !== undefined) setCategoryPageMode(newState.categoryPageMode);
        if (newState.languagePageMode !== undefined) setLanguagePageMode(newState.languagePageMode);
        if (newState.planPageMode !== undefined) setPlanPageMode(newState.planPageMode);
    };

    const triggerToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => {
            setToast({ show: false, message: '', type: 'success' });
        }, 3500);
    };

    const isAdmin = user.isLoggedIn && (
        (user.role && user.role.toString().toLowerCase() === 'admin') ||
        user.email === 'admin@booksystem.com'
    );
    const isVendor = user.isLoggedIn && (
        user.role && user.role.toString().toLowerCase().includes('vendor')
    );

    const openAuthModal = (mode = 'login') => {
        try {
            if (typeof setAuthError === 'function') setAuthError('');
            if (typeof setAuthSuccessMsg === 'function') setAuthSuccessMsg('');
            if (typeof setAuthMode === 'function') setAuthMode(mode);
            if (typeof setIsAuthOpen === 'function') setIsAuthOpen(false);
            if (typeof setIsPlanModalOpen === 'function') setIsPlanModalOpen(false);
            if (typeof setReadingBook === 'function') setReadingBook(null);
            if (typeof setActiveTab === 'function') setActiveTab('auth');
            if (typeof changeNavState === 'function') changeNavState({ activeTab: 'auth' });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            console.error('openAuthModal error:', err);
        }
    };
    const openStandalonePage = (tabName, book = null) => {
        setIsAuthOpen(false);
        if (typeof setIsPlanModalOpen === 'function') setIsPlanModalOpen(false);
        if (typeof setReadingBook === 'function') setReadingBook(null);
        if (tabName === 'book-plans' && typeof setSelectedPlanBook === 'function') {
            setSelectedPlanBook(book || null);
        }
        changeNavState({ activeTab: tabName });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSelectAllMasterRows = (e, items) => {
        if (e.target.checked) {
            const allIds = items.map(item => item.id);
            setSelectedMasterIds(allIds);
        } else {
            setSelectedMasterIds([]);
            setSelectedCustomerForProfile(null);
        }
    };

    const handleSelectSingleMasterRow = (id) => {
        setSelectedMasterIds(prev =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const handleOpenPdfModal = (bookObj) => {
        if (!bookObj) {
            triggerToast("Record missing!", "error");
            return;
        }
        window.history.pushState({ modal: 'reader' }, '');
        setSelectedBookForDrm(bookObj);
        saveReadingProgressToBackend(bookObj, 1);
    };

    const handleClosePdfModal = () => {
        if (window.clearApiCache) {
            window.clearApiCache('my-library');
        }
        setSelectedBookForDrm(null);
    };

    useEffect(() => {
        const forceCloseHandler = () => {
            if (window.clearApiCache) window.clearApiCache('my-library');
            setSelectedBookForDrm(null);
        };
        window.addEventListener('forceCloseDrmReader', forceCloseHandler);
        return () => window.removeEventListener('forceCloseDrmReader', forceCloseHandler);
    }, []);

    const fetchPlansMaster = async () => {
        try {
            const res = await fetch('/api/plan/get-all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setPlansList(Array.isArray(data) ? data : []);
            }
        } catch (e) { console.error("Fetch plans error:", e); }
    };

    const fetchCategories = async () => {
        try {
            const res = await fetch('/api/category/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setCategoriesList(data.map(c => {
                        const rawCode = c.categoryCode || c.CategoryCode || c.id || c.Id || c.code;
                        const rawName = c.categoryName || c.CategoryName || c.name || rawCode;
                        return {
                            id: rawCode,
                            categoryCode: rawCode,
                            categoryName: rawName,
                            description: c.description || c.Description || 'System Category',
                            raw: c
                        };
                    }));
                }
            }
        } catch (e) { console.error("Fetch categories error:", e); }
    };

    const fetchLanguagesMaster = async () => {
        try {
            const res = await fetch('/api/language/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setLanguagesList(data.map(l => {
                        const rawId = l.id || l.Id || l.languageCode || l.LanguageCode || l.code;
                        return {
                            id: rawId,
                            code: rawId,
                            name: l.languageName || l.LanguageName || l.name || rawId,
                            desc: 'System Language',
                            raw: l
                        };
                    }));
                }
            }
        } catch (e) { console.error("Fetch languages error:", e); }
    };

    const fetchKeywordsMaster = async () => {
        try {
            const res = await fetch('/api/keyword/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setKeywordsList(data.map(k => ({
                        id: k.id || k.Id || k.keywordCode || k.KeywordCode,
                        code: k.keywordCode || k.KeywordCode,
                        name: k.keywordName || k.KeywordName,
                        desc: k.description || k.Description || 'Core Search Term',
                        raw: k
                    })));
                }
            }
        } catch (e) { console.error("Fetch keywords error:", e); }
    };

    const fetchCustomersMaster = async () => {
        try {
            const res = await fetch('/api/admin/admin/customers-list');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setCustomersList(data.map(c => ({
                        ...c,
                        id: c.id || c.Id || c.custId || c.CustId
                    })));
                }
            }
        } catch (e) { console.error("Fetch customers error:", e); }
    };

    const fetchAuthorsMaster = async () => {
        try {
            const res = await fetch('/api/authors/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setAuthorsList(data.map(a => ({
                        id: a.id || a.Id,
                        name: a.authorName || a.AuthorName || a.name || a.Name,
                        desc: `Created: ${new Date(a.createdAt || a.CreatedAt || Date.now()).toLocaleDateString()}`,
                        raw: a
                    })));
                }
            }
        } catch (e) { console.error("Fetch authors error:", e); }
    };

    const fetchVendorsMaster = async () => {
        try {
            const res = await fetch('/api/vendor/get-all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setVendorsList(Array.isArray(data) ? data : []);
            }
        } catch (e) { console.error("Fetch vendors error:", e); }
    };

    const fetchStoreBooks = async () => {
        setLoadingBooks(true);
        try {
            const res = await fetch('/api/reader/catalog/all-books');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setStoreBooks(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error("Fetch store books error:", e);
        } finally {
            setLoadingBooks(false);
        }
    };

    const fetchStoreJournals = async () => {
        try {
            const res = await fetch('/api/journal/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                const activeOnly = Array.isArray(data) ? data.filter(j => j.isActive !== false) : [];
                setStoreJournals(activeOnly);
            }
        } catch (e) {
            console.error("Fetch store journals error:", e);
        }
    };
    const fetchContactMessages = async () => {
        try {
            const res = await fetch('/api/contactmessages');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setContactMessages(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error("Fetch contact messages error:", e);
        }
    };

    const getBookAuthorName = (b) => {
        if (!b) return 'Dr. Samuel Hahnemann';
        const possibleAuthor = b.authorName || b.AuthorName || b.author || b.Author || b.author_name || b.Author_Name;

        if (possibleAuthor && possibleAuthor !== 'System Administrator' && possibleAuthor.trim() !== '') {
            return possibleAuthor;
        }

        const authorId = b.authorId || b.AuthorId || b.authorCode || b.AuthorCode;
        if (authorId && authorsList.length > 0) {
            const foundAuthor = authorsList.find(a => String(a.id) === String(authorId) || String(a.name) === String(authorId));
            if (foundAuthor) return foundAuthor.name;
        }

        return possibleAuthor || 'Dr. Samuel Hahnemann';
    };

    const getBookCategoryName = (b) => {
        if (!b) return 'General';

        const directName = b.categoryName || b.CategoryName || b.category_name || b.Category_Name;
        if (directName && directName.trim() !== '') {
            return directName;
        }

        const catCode = b.categoryCode || b.CategoryCode || b.category || b.Category;
        if (catCode && categoriesList.length > 0) {
            const foundCategory = categoriesList.find(c =>
                String(c.id).toLowerCase() === String(catCode).toLowerCase() ||
                String(c.categoryCode).toLowerCase() === String(catCode).toLowerCase()
            );
            if (foundCategory && foundCategory.categoryName) {
                return foundCategory.categoryName;
            }
        }

        return catCode || 'General';
    };

    const getBookPublisherName = (b) => {
        if (!b) return 'System Administrator';
        return b.publishedBy || b.PublishedBy || b.createdBy || b.CreatedBy || b.publisherName || b.PublisherName || b.createdByName || 'System Administrator';
    };

    const fetchAuthorBooks = async () => {
        try {
            let res = await fetch('/api/author/book/my-books');
            let data = [];
            if (res.ok) data = await window.safeJsonParse(res);

            if (!Array.isArray(data) || data.length === 0) {
                const fallbackRes = await fetch('/api/reader/catalog/all-books');
                if (fallbackRes.ok) data = await window.safeJsonParse(fallbackRes);
            }

            if (Array.isArray(data)) {
                setMyAuthorBooks(data.map(b => {
                    const actualAuthor = getBookAuthorName(b);
                    const publisher = getBookPublisherName(b);
                    const actualCategory = getBookCategoryName(b);

                    return {
                        id: b.id || b.Id || b.itemNo || b.ItemNo || 'N/A',
                        itemNo: b.itemNo || b.ItemNo || b.id || 'N/A',
                        itemName: b.itemName || b.ItemName || b.title || 'Untitled Book',
                        categoryCode: actualCategory,
                        isbn: b.isbn || b.ISBN || b.Isbn || 'N/A',
                        authorName: actualAuthor,
                        publishedBy: publisher,
                        vendorName: b.vendorName || b.VendorName || 'In-House (B. Jain)',
                        language: b.language || b.Language || 'English',
                        price: b.price !== undefined ? b.price : (b.Price !== undefined ? b.Price : 0),
                        noOfPages: b.noOfPages || b.NoOfPages || 1,
                        isPublished: b.isPublished !== undefined ? b.isPublished : (b.IsPublished !== undefined ? b.IsPublished : false),
                        raw: {
                            ...b,
                            extractedAuthorName: actualAuthor,
                            extractedPublisherName: publisher,
                            extractedCategoryName: actualCategory
                        }
                    };
                }));
            }
        } catch (e) {
            console.error("Fetch author books error:", e);
        }
    };

    const handleReadAccess = async (bookObj) => {
        if (!user.isLoggedIn) {
            setPendingBookForPlan(bookObj);
            openAuthModal('login');
            return;
        }

        const targetId = bookObj.id || bookObj.Id || bookObj.bookId;

        const openBookWithSavedProgress = async () => {
            let resumePage = bookObj.initialPage || bookObj.lastReadPage || 1;
            try {
                const libRes = await fetch(`/api/reader/my-library?_t=${Date.now()}`, { noCache: true });
                if (libRes.ok) {
                    const libData = await window.safeJsonParse(libRes);
                    const found = Array.isArray(libData) && libData.find(item =>
                        String(item.bookId).toLowerCase() === String(targetId).toLowerCase()
                    );
                    if (found && found.lastReadPage > 1) {
                        resumePage = found.lastReadPage;
                    }
                }
            } catch (e) { }

            const bookWithResume = { ...bookObj, initialPage: resumePage };
            window.history.pushState({ modal: 'reader' }, '');
            setSelectedBookForDrm(bookWithResume);
        };

        if (isAdmin) {
            await openBookWithSavedProgress();
            return;
        }

        const isOwned = await checkBookOwnership(targetId);

        if (isOwned) {
            await openBookWithSavedProgress();
            return;
        }

        const hasPlanHistory = hasEverPurchasedPlan || await checkUserPlanHistory();
        if (!hasPlanHistory) {
            setPendingBookForPlan(bookObj);
            changeNavState({ activeTab: 'user-plans' });
            triggerToast("You Don't have this book please Purchase the plane!");
            return;
        }

        triggerToast("You don't have this book in your bundle and Subscription plane .", "error");
        handleOpenSingleBookCheckoutWithSuggestion(bookObj);
    };

    
    useEffect(() => {
        let isMounted = true;

        const initAppFast = async () => {
            await Promise.allSettled([
                fetchStoreBooks(),
                fetchStoreJournals(),
                fetchCategories(),
                fetchPlansMaster(),
                fetchLanguagesMaster(),
                fetch('/api/account/me')
                    .then(res => res.ok ? window.safeJsonParse(res) : null)
                    .then(data => {
                        if (!isMounted) return;
                        if (data && data.email && localStorage.getItem('isExplicitLogin') === 'true') {
                            const primaryRole = data.roles && data.roles.includes('Vendor')
                                ? 'Vendor'
                                : (data.roles && data.roles.length > 0 ? data.roles[0] : 'Reader');
                            setUser({
                                isLoggedIn: true,
                                fullName: data.fullName || data.email.split('@')[0],
                                email: data.email,
                                role: primaryRole
                            });
                            checkUserPlanHistory();
                        } else {
                            setUser({ isLoggedIn: false, fullName: '', email: '', role: '' });
                        }
                    })
                    .catch(() => {
                        if (isMounted) setUser({ isLoggedIn: false, fullName: '', email: '', role: '' });
                    })
            ]);
        };

        initAppFast();
        return () => { isMounted = false; };
    }, []);

    useEffect(() => {
        if (!user.isLoggedIn || storeBooks.length === 0) return;

        const params = new URLSearchParams(window.location.search);
        const readBookId = params.get('readBookId');
        const targetPage = parseInt(params.get('page') || '1', 10) || 1;

        if (readBookId) {
            const matchedBook = storeBooks.find(b =>
                String(b.id || b.Id || b.itemNo || b.bookId) === String(readBookId)
            );

            if (matchedBook) {
                const bookWithStartPage = { ...matchedBook, initialPage: targetPage };
                saveReadingProgressToBackend(matchedBook, targetPage);
                setSelectedBookForDrm(bookWithStartPage);
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        }
    }, [user.isLoggedIn, storeBooks]);

    useEffect(() => {
        setSelectedMasterIds([]);
        if (!isAdmin) return;

        if (selectedMaster === 'customers') fetchCustomersMaster();
        else if (selectedMaster === 'plans') fetchPlansMaster();
        else if (selectedMaster === 'authors') fetchAuthorsMaster();
        else if (selectedMaster === 'categories') fetchCategories();
        else if (selectedMaster === 'languages') fetchLanguagesMaster();
        else if (selectedMaster === 'keywords') fetchKeywordsMaster();
        else if (selectedMaster === 'vendors') fetchVendorsMaster();
        else if (selectedMaster === 'messages') fetchContactMessages();
        else if (selectedMaster === 'items') {
            Promise.allSettled([fetchAuthorBooks(), fetchVendorsMaster(), fetchAuthorsMaster()]);
        }
    }, [selectedMaster, isAdmin]);

    useEffect(() => {
        if (user.isLoggedIn && isAdmin && activeTab === 'admin') {
            Promise.allSettled([
                fetchAuthorBooks(),
                fetchAuthorsMaster(),
                fetchCategories(),
                fetchLanguagesMaster(),
                fetchContactMessages()
            ]);
        }
    }, [user.isLoggedIn, user.role, activeTab]);

    const toggleColumn = (colKey) => {
        setVisibleColumns(prev => ({ ...prev, [colKey]: !prev[colKey] }));
    };

    const handleApproveBook = async (bookObj, itemName) => {
        try {
            const targetId = typeof bookObj === 'object' && bookObj !== null
                ? (bookObj.id || bookObj.Id || bookObj.itemNo || bookObj.ItemNo)
                : bookObj;

            const res = await fetch(`/api/author/book/approve-book/${targetId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await window.safeJsonParse(res);

            if (res.ok && (data.success !== false)) {
                triggerToast(data.message || `Book '${itemName}' approved & live on Store Catalogue!`);
                await Promise.allSettled([fetchAuthorBooks(), fetchStoreBooks()]);
            } else {
                triggerToast(data.message || "Approval failed. Check server logs.", 'error');
            }
        } catch (err) {
            triggerToast("Error approving book: " + err.message, 'error');
        }
    };

    const handleOpenEditPlan = (plan) => {
        setEditingPlan(plan);
        changeNavState({ selectedMaster: 'plans', planPageMode: 'edit-plan-page' });
    };

    const handlePlanSavedSuccess = async (msg) => {
        if (msg) triggerToast(msg);
        setEditingPlan(null);
        if (window.clearApiCache) window.clearApiCache('/api/plan/');
        await fetchPlansMaster();
    };

    const handleAddKeywordMaster = async (e) => {
        e.preventDefault();
        if (!kwNameInput || !kwNameInput.trim()) return triggerToast("Keyword Name is required.", 'error');

        try {
            const res = await fetch('/api/keyword/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    keywordName: kwNameInput.trim(),
                    description: kwDescInput.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast(`Keyword '${kwNameInput.trim()}' saved to Database!`);
                setKwNameInput('');
                setKwDescInput('');
                setShowAddModal(false);
                await fetchKeywordsMaster();
            } else {
                triggerToast(data.message || "Failed to add Keyword.", 'error');
            }
        } catch (err) {
            triggerToast("Error saving Keyword: " + err.message, 'error');
        }
    };

    const handleOpenEditKeyword = (kw) => {
        setEditingKeyword(kw);
        setEditKwName(kw.keywordName || kw.KeywordName || kw.name || '');
        setEditKwDesc(kw.description || kw.Description || kw.desc || '');
    };

    const handleSaveUpdateKeyword = async (e) => {
        e.preventDefault();
        if (!editKwName || !editKwName.trim()) return triggerToast("Keyword Name is required.", 'error');

        setIsUpdatingKeyword(true);
        const kwId = editingKeyword.id || editingKeyword.Id;

        try {
            const res = await fetch(`/api/keyword/update/${kwId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    keywordName: editKwName.trim(),
                    description: editKwDesc.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast("Keyword details updated successfully!");
                setEditingKeyword(null);
                await fetchKeywordsMaster();
            } else {
                triggerToast(data.message || "Failed to update keyword.", 'error');
            }
        } catch (err) {
            triggerToast("Error updating keyword: " + err.message, 'error');
        } finally {
            setIsUpdatingKeyword(false);
        }
    };

    const handleOpenEditLanguagePage = (langObj) => {
        setEditingLanguage(langObj);
        changeNavState({ languagePageMode: 'edit-language-page' });
    };

    const handleOpenEditCategoryPage = (catObj) => {
        setEditingCategory(catObj);
        changeNavState({ categoryPageMode: 'edit-category-page' });
    };

    const handleSaveQuickCategory = async (e) => {
        e.preventDefault();
        if (!quickCategoryName.trim()) return triggerToast("Please enter Category Name.", 'error');

        try {
            const res = await fetch('/api/category/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    categoryName: quickCategoryName.trim(),
                    description: 'Manually added quick category'
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                await fetchCategories();
                setQuickCategoryName('');
                setQuickCategoryCode('');
                setShowAddCategoryModal(false);
                triggerToast(`Category '${quickCategoryName.trim()}' saved successfully!`);
            } else {
                triggerToast(data.message || "Failed to add Category.", 'error');
            }
        } catch (err) {
            triggerToast("Error: " + err.message, 'error');
        }
    };

    const handleSaveQuickLanguage = async (e) => {
        e.preventDefault();
        if (!quickLanguageName.trim()) return triggerToast("Please enter Language Name.", 'error');

        try {
            const res = await fetch('/api/language/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    languageName: quickLanguageName.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                await fetchLanguagesMaster();
                setQuickLanguageName('');
                setShowAddLanguageModal(false);
                triggerToast(`Language '${quickLanguageName.trim()}' saved successfully!`);
            } else {
                triggerToast(data.message || "Failed to add Language.", 'error');
            }
        } catch (err) {
            triggerToast("Error: " + err.message, 'error');
        }
    };

    const handleSaveQuickAuthor = async (e) => {
        e.preventDefault();
        if (!quickAuthorName.trim()) return triggerToast("Please enter Author Name.", 'error');

        try {
            const res = await fetch('/api/authors/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ authorName: quickAuthorName.trim() })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                await fetchAuthorsMaster();
                setQuickAuthorName('');
                setShowAddAuthorModal(false);
                triggerToast(`Author '${quickAuthorName.trim()}' created successfully!`);
            } else {
                triggerToast(data.message || "Failed to add author.", 'error');
            }
        } catch (err) {
            triggerToast("Error creating author: " + err.message, 'error');
        }
    };

    const handleOpenEditAuthorPage = (authorObj) => {
        setEditingAuthor(authorObj);
        changeNavState({ authorPageMode: 'edit-author-page' });
    };

    const confirmDeleteSelectedMaster = async () => {
        let targetItems = [];
        if (deleteConfirmModal.id) {
            targetItems = [deleteConfirmModal.id];
        } else if (deleteConfirmModal.ids && deleteConfirmModal.ids.length > 0) {
            targetItems = deleteConfirmModal.ids;
        }

        if (!targetItems.length) {
            setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' });
            setSelectedMasterIds([]);
            return;
        }

        let successCount = 0;

        for (const targetVal of targetItems) {
            if (!targetVal) continue;

            const cleanVal = String(targetVal).trim();
            const encodedVal = encodeURIComponent(cleanVal);
            let endpoints = [];

            if (selectedMaster === 'items') {
                endpoints = [
                    `/api/author/book/delete-book/${encodedVal}`,
                    `/api/author/book/delete/${encodedVal}`
                ];
            } else if (selectedMaster === 'plans') {
                endpoints = [`/api/plan/delete/${encodedVal}`];
            } else if (selectedMaster === 'authors') {
                endpoints = [`/api/authors/delete/${encodedVal}`];
            } else if (selectedMaster === 'categories') {
                endpoints = [`/api/category/delete/${encodedVal}`];
            } else if (selectedMaster === 'languages') {
                endpoints = [`/api/language/delete/${encodedVal}`];
            } else if (selectedMaster === 'keywords') {
                endpoints = [`/api/keyword/delete/${encodedVal}`];
            } else if (selectedMaster === 'customers') {
                endpoints = [`/api/admin/admin/delete-customer/${encodedVal}`];
            } else if (selectedMaster === 'messages') {
                endpoints = [`/api/contactmessages/${encodedVal}`];
            }
            let deletedSuccessfully = false;

            for (const url of endpoints) {
                try {
                    let res = await fetch(url, { method: 'DELETE' });
                    if (!res.ok) {
                        res = await fetch(url, { method: 'POST' });
                    }
                    if (res.ok) {
                        deletedSuccessfully = true;
                        break;
                    }
                } catch (e) {
                    console.warn(`Delete request error for ${url}:`, e);
                }
            }

            if (deletedSuccessfully) {
                successCount++;
            }
        }

        setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' });
        setSelectedMasterIds([]);

        if (successCount > 0) {
            triggerToast(`${successCount} record(s) deleted successfully!`);

            if (selectedMaster === 'items') {
                await Promise.allSettled([fetchAuthorBooks(), fetchStoreBooks()]);
            } else if (selectedMaster === 'plans') await fetchPlansMaster();
            else if (selectedMaster === 'authors') await fetchAuthorsMaster();
            else if (selectedMaster === 'categories') await fetchCategories();
            else if (selectedMaster === 'languages') await fetchLanguagesMaster();
            else if (selectedMaster === 'keywords') await fetchKeywordsMaster();
            else if (selectedMaster === 'customers') await fetchCustomersMaster();
            else if (selectedMaster === 'messages') await fetchContactMessages();
        } else {
            triggerToast("Failed to delete selected record(s). Check API route constraints.", 'error');
        }
    };

    const handleAddCustomer = async (e) => {
        e.preventDefault();
        if (!custNameInput || !custEmailInput) return triggerToast("Customer Name & Email are required.", 'error');

        try {
            const res = await fetch('/api/customer/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    custName: custNameInput.trim(),
                    mobileNo: custMobileInput.trim(),
                    emailId: custEmailInput.trim(),
                    address1: custAddressInput.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast("Customer Master added successfully!");
                setCustNameInput('');
                setCustMobileInput('');
                setCustEmailInput('');
                setCustAddressInput('');
                setShowAddModal(false);
                await fetchCustomersMaster();
            } else {
                triggerToast(data.message || "Failed to add customer.", 'error');
            }
        } catch (err) {
            triggerToast("Error adding customer: " + err.message, 'error');
        }
    };

    const handleOpenEditCustomer = (cust) => {
        setEditingCustomer(cust);
        setEditCustName(cust.custName || cust.CustName || cust.name || '');
        setEditCustMobile(cust.mobileNo || cust.MobileNo || '');
        setEditCustEmail(cust.emailId || cust.EmailId || '');
        setEditCustAddress(cust.address1 || cust.Address1 || '');
    };

    const handleSaveUpdateCustomer = async (e) => {
        e.preventDefault();
        if (!editCustName || !editCustEmail) return triggerToast("Customer Name & Email are required.", 'error');

        setIsUpdatingCustomer(true);
        try {
            const res = await fetch(`/api/customer/update/${editingCustomer.id || editingCustomer.Id || editingCustomer.custId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    custName: editCustName.trim(),
                    mobileNo: editCustMobile.trim(),
                    emailId: editCustEmail.trim(),
                    address1: editCustAddress.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast("Customer Record updated successfully!");
                setEditingCustomer(null);
                await fetchCustomersMaster();
            } else {
                triggerToast(data.message || "Failed to update customer.", 'error');
            }
        } catch (err) {
            triggerToast("Error updating customer: " + err.message, 'error');
        } finally {
            setIsUpdatingCustomer(false);
        }
    };

    const handleOpenEditBook = (book) => {
        setEditingBook(book);
        changeNavState({ bookPageMode: 'edit-book-page' });
    };

    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');
        setAuthSuccessMsg('');
        setAuthLoading(true);

        const rawMobile =
            (typeof mobileInput !== 'undefined' && mobileInput) ||
            (typeof phoneInput !== 'undefined' && phoneInput) ||
            (typeof registerMobile !== 'undefined' && registerMobile) ||
            '';
        const cleanMobile = String(rawMobile).trim();

        const endpoint = authMode === 'login' ? '/api/account/login' : '/api/account/register';
        const payload = authMode === 'login'
            ? { email: emailInput.trim(), password: passwordInput }
            : {
                fullName: fullNameInput.trim(),
                email: emailInput.trim(),
                phoneNumber: cleanMobile || null,
                mobileNumber: cleanMobile || null,
                password: passwordInput,
                confirmPassword: passwordInput,
                country: 'India',
                userCategory: selectedRoleInput === 'Author'
                    ? 'Author / Publisher'
                    : selectedRoleInput === 'Publisher'
                        ? 'Author / Publisher'
                        : 'Homeopathy Student',
                selectedRole: selectedRoleInput === 'Author' ? 1 : selectedRoleInput === 'Publisher' ? 2 : 3
            };

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await window.safeJsonParse(response);
            if (response.ok) {
                if (authMode === 'register') {
                    setAuthSuccessMsg('Registration successful! Please sign in now.');
                    setAuthMode('login');
                    setPasswordInput('');
                    setFullNameInput('');
                    if (typeof setMobileInput === 'function') setMobileInput('');
                    if (typeof setPhoneInput === 'function') setPhoneInput('');
                    setIsAuthOpen(false);
                    changeNavState({ activeTab: 'auth' });
                } else {
                    const rolesLower = Array.isArray(data.roles) ? data.roles.map(r => r.toLowerCase()) : [];
                    const assignedRole = rolesLower.includes('admin')
                        ? 'Admin'
                        : rolesLower.includes('vendor')
                            ? 'Vendor'
                            : (data.roles && data.roles.length > 0 ? data.roles[0] : 'Reader');

                    localStorage.setItem('isExplicitLogin', 'true');
                    if (data.sessionToken) {
                        localStorage.setItem('sessionToken', data.sessionToken);
                    }

                    const resolvedMobile =
                        data.mobileNumber ||
                        data.phoneNumber ||
                        data.MobileNumber ||
                        data.PhoneNumber ||
                        cleanMobile ||
                        '';

                    const loggedInUser = {
                        isLoggedIn: true,
                        fullName: data.fullName || emailInput.split('@')[0],
                        email: emailInput.trim(),
                        mobileNumber: resolvedMobile,
                        phoneNumber: resolvedMobile,
                        role: assignedRole
                    };

                    setUser(loggedInUser);
                    if (typeof setCurrentUser === 'function') {
                        setCurrentUser(loggedInUser);
                    }

                    const targetProfileTab = assignedRole.toLowerCase() === 'vendor'
                        ? 'vendor-profile'
                        : assignedRole.toLowerCase() === 'admin'
                            ? 'admin'
                            : 'reader-profile';

                    setActiveTab(targetProfileTab);
                    changeNavState({ activeTab: targetProfileTab });

                    if (typeof checkUserPlanHistory === 'function') {
                        checkUserPlanHistory();
                    }

                    if (typeof syncUserPlanAndProfileAfterAuth === 'function') {
                        await syncUserPlanAndProfileAfterAuth(loggedInUser);
                    } else if (typeof setForceProfileOnboarding === 'function') {
                        setForceProfileOnboarding(true);
                    }

                    setIsAuthOpen(false);
                    setEmailInput('');
                    setPasswordInput('');

                    triggerToast(`Welcome back, ${data.fullName || 'User'}!`);
                }
            } else {
                setAuthError(Array.isArray(data) ? data.map(err => err.description || err).join(', ') : (data.message || `Authentication failed (${response.status}).`));
            }
        } catch (err) {
            setAuthError('Connection error: ' + err.message);
        } finally {
            setAuthLoading(false);
        }
    };
    const syncUserPlanAndProfileAfterAuth = async (loggedInUser) => {
        const token = localStorage.getItem('sessionToken');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        try {
            const [subRes, memRes, profRes] = await Promise.all([
                fetch('/api/plan/my-subscription-status', { headers }),
                fetch('/api/plan/my-profile-membership', { headers }),
                fetch('/api/reader/profile-status', { headers })
            ]);

            const subData = subRes.ok ? await subRes.json() : null;
            const memData = memRes.ok ? await memRes.json() : null;
            const profData = profRes.ok ? await profRes.json() : null;

            if (memData && typeof setActiveMembership === 'function') {
                setActiveMembership(memData);
            }

            if (subData && subData.planName && typeof setActivePlanName === 'function') {
                setActivePlanName(subData.planName);
            }

            const alreadyCompleted = Boolean(
                profData?.hasProfile ||
                profData?.requiresProfileForm === false ||
                subData?.hasProfile
            );

            if (typeof setForceProfileOnboarding === 'function') {
                setForceProfileOnboarding(!alreadyCompleted);
            }

            if (typeof setCurrentUser === 'function' && loggedInUser) {
                setCurrentUser((prev) => ({
                    ...prev,
                    ...loggedInUser,
                    hasActivePlan: Boolean(subData?.hasActivePlan),
                    activePlanName: subData?.planName || prev?.activePlanName || '',
                    qualification: profData?.qualification ?? prev?.qualification ?? '',
                    institutionName: profData?.institutionName ?? prev?.institutionName ?? ''
                }));
            }
        } catch (err) {
            console.error('Auth plan/profile sync error:', err);
        }
    };

    const handleForgotPasswordSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');
        setAuthSuccessMsg('');

        if (newPasswordInput !== confirmPasswordInput) {
            setAuthError("New Password and Confirm Password do not match  .");
            return;
        }

        setAuthLoading(true);

        try {
            const response = await fetch('/api/account/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: forgotEmailInput.trim(),
                    newPassword: newPasswordInput,
                    confirmPassword: confirmPasswordInput
                })
            });

            const data = await window.safeJsonParse(response);
            if (response.ok) {
                triggerToast(data.message || "Password  reset successfully !");
                setAuthMode('login');
                setEmailInput(forgotEmailInput);
                setForgotEmailInput('');
                setNewPasswordInput('');
                setConfirmPasswordInput('');
            } else {
                setAuthError(data.message || `Failed to reset password (${response.status}).`);
            }
        } catch (err) {
            setAuthError("Connection error: " + err.message);
        } finally {
            setAuthLoading(false);
        }
    };

    const handleLogout = async () => {
        try { await fetch('/api/account/logout', { method: 'POST' }); } catch (e) { }
        localStorage.removeItem('isExplicitLogin');
        localStorage.removeItem('sessionToken');
        window.clearApiCache();
        setUser({ isLoggedIn: false, fullName: '', email: '', role: '' });
        changeNavState({ activeTab: 'store' });
        setProfileDropdown(false);
        triggerToast("Signed out successfully!");
    };

    const getMasterRenderData = () => {
        switch (selectedMaster) {
            case 'items':
                return myAuthorBooks.map(b => {
                    const recordId = b.id || b.Id || (b.raw ? (b.raw.id || b.raw.Id || b.raw.itemNo) : b.itemNo);
                    const recordName = b.itemName || (b.raw ? b.raw.itemName : 'Book');

                    return {
                        id: recordId,
                        name: recordName,
                        desc: `Category: ${b.categoryCode} | ISBN: ${b.isbn} | Author: ${b.authorName} | Published By: ${b.publishedBy} | Language: ${b.language} | Price: ₹${b.price} | Pages: ${b.noOfPages}`,
                        isPublished: b.isPublished,
                        raw: b.raw || b
                    };
                });
            case 'plans':
                return plansList.map(p => ({
                    id: p.id || p.Id,
                    name: p.planName || p.PlanName,
                    desc: `Price: ₹${p.priceIncludingTax || p.PriceIncludingTax} (Inc. ${p.taxPercentage || p.TaxPercentage}% Tax) | Validity: ${p.validityInDays || p.ValidityInDays} Days | Target: ${p.targetUser || p.TargetUser} | Max Books: ${(p.maxBookLimit === -1 || p.MaxBookLimit === -1) ? 'Unlimited' : (p.maxBookLimit || p.MaxBookLimit)}`,
                    raw: p
                }));
            case 'authors':
                return authorsList.map(a => ({
                    id: a.id,
                    name: a.name || a.authorName,
                    desc: a.desc,
                    raw: a.raw || a
                }));
            case 'categories':
                return categoriesList.map(c => ({
                    id: c.categoryCode || c.id,
                    name: c.categoryName || 'General',
                    desc: c.description || 'System Category',
                    raw: c.raw || c
                }));
            case 'languages':
                return languagesList.map(l => ({
                    id: l.id || l.code,
                    name: l.name || 'English',
                    desc: l.desc || 'System Language',
                    raw: l.raw || l
                }));
            case 'keywords':
                return keywordsList.map(k => ({
                    id: k.id || k.code,
                    name: k.name || k.keywordName || 'Homoeopathy',
                    desc: k.desc || k.description || 'Core Search Term',
                    raw: k.raw || k
                }));
            case 'customers':
                return customersList.map(c => ({
                    id: c.id || c.custId || c.CustId,
                    name: c.custName || c.CustName || 'Reader User',
                    mobileNo: c.mobileNo || c.MobileNo || '-',
                    emailId: c.emailId || c.EmailId || '-',
                    address: [c.address1 || c.Address1, c.address2 || c.Address2, c.landmark || c.Landmark].filter(Boolean).join(', ') || '-',
                    state: c.state || c.State || '-',
                    country: c.country || c.Country || 'India',
                    postalCode: c.postalCode || c.PostalCode || '-',
                    raw: c
                }));
            case 'messages':
                return contactMessages.map(m => ({
                    id: m.id,
                    name: m.senderName,
                    desc: m.messageText,
                    emailId: m.emailAddress,
                    raw: m
                }));
            default:
                return [];
        }
    };

    const getMasterHeaderConfig = () => {
        switch (selectedMaster) {
            case 'vendors':
                return { title: 'VENDOR MASTER DIRECTORY', buttonText: 'Add Vendor' };
            case 'plans':
                return { title: 'SUBSCRIPTION PLAN LIST', buttonText: 'Add New Plan' };
            case 'bundles':
                return { title: 'BUNDLE LIST', buttonText: '' };
            case 'authors':
                return { title: 'AUTHOR LIST', buttonText: 'Add Author' };
            case 'categories':
                return { title: 'CATEGORIES LIST', buttonText: 'Add Category' };
            case 'languages':
                return { title: 'LANGUAGE LIST', buttonText: 'Add Language' };
            case 'keywords':
                return { title: 'KEYWORD LIST', buttonText: 'Add Keyword' };
            case 'customers':
                return { title: 'CUSTOMER LIST' };
            case 'messages':
                return { title: 'SUPPORT MESSAGES LIST', buttonText: '' };
            case 'items':
            default:
                return { title: 'BOOK LIST', buttonText: 'Add Item' };
        }
    };

    const currentMasterData = getMasterRenderData();
    const currentHeaderConfig = getMasterHeaderConfig();

    const filteredStoreBooks = useMemo(() => {
        if (!Array.isArray(storeBooks)) return [];

        const q = String(searchQuery || '').trim().toLowerCase();
        const qClean = q.replace(/[^a-z0-9]/g, '');
        const activeFilter = String(selectedCategoryFilter || 'All').trim();
        const mode = String(searchFieldMode || 'all').toLowerCase();

        return storeBooks.filter((b) => {
            if (!b || typeof b !== 'object') return false;

            const title = String(b.itemName ?? b.ItemName ?? b.title ?? '').toLowerCase();

            let author = '';
            try {
                author = String(
                    (typeof getBookAuthorName === 'function' ? getBookAuthorName(b) : '') ||
                    b.author || b.Author || b.authorName || b.AuthorName || ''
                ).toLowerCase();
            } catch (e) {
                author = String(b.author || b.Author || b.authorName || b.AuthorName || '').toLowerCase();
            }

            const catCode = String(b.categoryCode ?? b.CategoryCode ?? '').toLowerCase();

            let catName = '';
            try {
                catName = String(
                    (typeof getBookCategoryName === 'function' ? getBookCategoryName(b) : '') ||
                    b.categoryName || b.CategoryName || ''
                ).toLowerCase();
            } catch (e) {
                catName = String(b.categoryName || b.CategoryName || '').toLowerCase();
            }

            const rawIsbn = String(extractBookIsbn(b) || '');
            const isbnLower = rawIsbn.trim().toLowerCase();
            const isbnClean = isbnLower.replace(/[^a-z0-9]/g, '');

            if (activeFilter && activeFilter.toLowerCase() !== 'all') {
                const f = activeFilter.toLowerCase();
                const matchesCategoryFilter =
                    (catName && catName.includes(f)) ||
                    (catCode && catCode.includes(f));
                if (!matchesCategoryFilter) return false;
            }

            if (!q) return true;

            const matchesIsbn =
                (isbnLower.length > 0 && isbnLower.includes(q)) ||
                (qClean.length > 0 && isbnClean.includes(qClean));

            if (mode === 'isbn') {
                return matchesIsbn;
            }
            if (mode === 'title') {
                return (title && title.includes(q)) || (author && author.includes(q));
            }
            if (mode === 'category') {
                return (catName && catName.includes(q)) || (catCode && catCode.includes(q));
            }

            return (
                (title && title.includes(q)) ||
                (author && author.includes(q)) ||
                (catName && catName.includes(q)) ||
                (catCode && catCode.includes(q)) ||
                matchesIsbn
            );
        });
    }, [
        storeBooks,
        searchQuery,
        searchFieldMode,
        selectedCategoryFilter,
        getBookAuthorName,
        getBookCategoryName,
        extractBookIsbn
    ]);

    const scrollToHomeSection = (sectionId) => {
        const smoothScrollToTarget = () => {
            const el = document.getElementById(sectionId);
            if (!el) return;
            const headerOffset = 88;
            const elementPosition = el.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        };

        if (activeTab !== 'store') {
            changeNavState({ activeTab: 'store' });
            setTimeout(smoothScrollToTarget, 180);
        } else {
            smoothScrollToTarget();
        }
    };

    const filteredStoreJournals = storeJournals.filter(j => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (j.name || '').toLowerCase().includes(q) ||
            (j.publisherName || '').toLowerCase().includes(q) ||
            (j.issn || '').toLowerCase().includes(q) ||
            (j.categoryName || '').toLowerCase().includes(q);
    });

    const isAllSelected = currentMasterData.length > 0 && currentMasterData.every(item => selectedMasterIds.includes(item.id));

    const AddBookFormComp = typeof window.AddBookForm !== 'undefined' ? window.AddBookForm : (typeof AddBookForm !== 'undefined' ? AddBookForm : null);
    const EditBookFormComp = typeof window.EditBookForm !== 'undefined' ? window.EditBookForm : (typeof EditBookForm !== 'undefined' ? EditBookForm : null);
    const AddAuthorFormComp = typeof window.AddAuthorForm !== 'undefined' ? window.AddAuthorForm : (typeof AddAuthorForm !== 'undefined' ? AddAuthorForm : null);
    const AddCategoryFormComp = typeof window.AddCategoryForm !== 'undefined' ? window.AddCategoryForm : (typeof AddCategoryForm !== 'undefined' ? AddCategoryForm : null);
    const EditCategoryFormComp = typeof window.EditCategoryForm !== 'undefined' ? window.EditCategoryForm : (typeof EditCategoryForm !== 'undefined' ? EditCategoryForm : null);
    const AddLanguageFormComp = typeof window.AddLanguageForm !== 'undefined' ? window.AddLanguageForm : (typeof AddLanguageForm !== 'undefined' ? AddLanguageForm : null);
    const EditLanguageFormComp = typeof window.EditLanguageForm !== 'undefined' ? window.EditLanguageForm : (typeof EditLanguageForm !== 'undefined' ? EditLanguageForm : null);
    const ExternalEditAuthorFormComp = typeof window.EditAuthorForm !== 'undefined' ? window.EditAuthorForm : (typeof EditAuthorForm !== 'undefined' ? EditAuthorForm : null);
    const AddPlanFormComp = typeof window.AddPlanForm !== 'undefined' ? window.AddPlanForm : (typeof AddPlanForm !== 'undefined' ? AddPlanForm : null);
    const VendorMasterComp = typeof window.VendorMaster !== 'undefined' ? window.VendorMaster : (typeof VendorMaster !== 'undefined' ? VendorMaster : null);
    const PlatformRevenueMasterComp = typeof window.PlatformRevenueMaster !== 'undefined' ? window.PlatformRevenueMaster : (typeof PlatformRevenueMaster !== 'undefined' ? PlatformRevenueMaster : null);
    const JournalMasterComp = typeof window.JournalMaster !== 'undefined' ? window.JournalMaster : (typeof JournalMaster !== 'undefined' ? JournalMaster : null);



    return (
        <div className="min-h-screen flex flex-col bg-gray-100 text-slate-800 w-full overflow-x-hidden relative">

            {toast.show && (
                <div className={`fixed top-5 right-5 z-[100] px-5 py-3 rounded-lg shadow-2xl font-bold text-xs flex items-center gap-3 transition-all transform animate-bounce ${toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
                    }`}>
                    <i className={`fa-solid ${toast.type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'} text-base`}></i>
                    <span>{toast.message}</span>
                </div>
            )}

            {/* TOP ANNOUNCEMENT BAR */}
            <div className="bg-navyDark text-white px-4 py-2 text-xs font-medium border-b border-white/10">
                <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
                    <span className="flex items-center space-x-2 mx-auto md:mx-0">
                        <span className="bg-emeraldPrimary/20 text-emeraldPrimary px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">Official Portal</span>
                        <span>Trusted by 60,000+ Homeopaths Worldwide | <strong>www.bjainrx.com</strong></span>
                    </span>
                    <div className="hidden md:flex items-center space-x-6 text-xs text-slate-300">
                        <button type="button" onClick={() => scrollToHomeSection('about-us')} className="hover:text-emeraldPrimary transition cursor-pointer">About BJainRx</button>
                        <button type="button" onClick={() => scrollToHomeSection('plans')} className="hover:text-emeraldPrimary transition cursor-pointer">Subscriptions</button>
                        <button type="button" onClick={() => scrollToHomeSection('contact')} className="hover:text-emeraldPrimary transition cursor-pointer"><i className="fa-solid fa-headset mr-1"></i> Support</button>
                    </div>
                </div>
            </div>

            {/* MAIN HEADER NAVIGATION */}
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm w-full">
                <div className="w-full px-4 sm:px-8 lg:px-12">
                    <div className="flex items-center justify-between h-20 gap-3">

                        {/* Brand Logo */}
                        <div
                            onClick={() => { setSelectedCategoryFilter('All'); changeNavState({ activeTab: 'store' }); }}
                            className="flex items-center space-x-3 cursor-pointer shrink-0">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                                <img
                                    src="/images/B.jainLogo.png"
                                    alt="B.JainRx Logo"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div>
                                <div className="flex items-center">
                                    <span className="text-2xl font-extrabold text-navyDark tracking-tight">B.Jain</span>
                                    <span className="text-2xl font-black text-emeraldPrimary tracking-wide">Rx</span>
                                </div>
                                <p className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">Digital Homeopathy Library</p>
                            </div>
                        </div>

                        {/* Navigation Links */}
                        <nav className="hidden xl:flex items-center space-x-6 text-sm font-semibold text-slate-700">
                            <button
                                type="button"
                                onClick={() => { setSelectedCategoryFilter('All'); changeNavState({ activeTab: 'store' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className={`transition cursor-pointer ${activeTab === 'store' ? 'text-emeraldPrimary font-bold' : 'hover:text-emeraldPrimary'}`}>
                                Home
                            </button>
                            <button type="button" onClick={() => scrollToHomeSection('about-us')} className="hover:text-emeraldPrimary transition cursor-pointer">About Us</button>

                            {/* Categories Dropdown */}
                            <div className="relative group">
                                <button type="button" onClick={() => scrollToHomeSection('catalog-section')} className="hover:text-emeraldPrimary transition flex items-center py-2 cursor-pointer">
                                    <span>Book Categories</span>
                                    <i className="fa-solid fa-chevron-down ml-1.5 text-xs text-slate-400 group-hover:text-emeraldPrimary transition"></i>
                                </button>
                                <div className="absolute left-0 top-full hidden group-hover:block w-64 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 text-xs space-y-1 z-50">
                                    <button
                                        type="button"
                                        onClick={() => { setSelectedCategoryFilter('All'); scrollToHomeSection('catalog-section'); }}
                                        className="w-full text-left block px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary cursor-pointer">
                                        All Publications ({storeBooks.length})
                                    </button>
                                    {categoriesList.length > 0 ? categoriesList.map(cat => (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => { setSelectedCategoryFilter(cat.categoryName); scrollToHomeSection('catalog-section'); }}
                                            className="w-full text-left block px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary cursor-pointer">
                                            {cat.categoryName}
                                        </button>
                                    )) : (
                                        <>
                                            <button type="button" onClick={() => { setSelectedCategoryFilter('Materia Medica'); scrollToHomeSection('catalog-section'); }} className="w-full text-left block px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary">Materia Medica</button>
                                            <button type="button" onClick={() => { setSelectedCategoryFilter('Repertory'); scrollToHomeSection('catalog-section'); }} className="w-full text-left block px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary">Repertory & Rubrics</button>
                                            <button type="button" onClick={() => { setSelectedCategoryFilter('Organon'); scrollToHomeSection('catalog-section'); }} className="w-full text-left block px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary">Organon & Philosophy</button>
                                            <button type="button" onClick={() => { setSelectedCategoryFilter('Clinical'); scrollToHomeSection('catalog-section'); }} className="w-full text-left block px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary">Clinical Therapeutics</button>
                                        </>
                                    )}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    scrollToHomeSection('plans');
                                }}
                                className="transition cursor-pointer hover:text-emeraldPrimary"
                            >
                                Plans &amp; Pricing
                            </button>
                            <button type="button" onClick={() => scrollToHomeSection('services')} className="hover:text-emeraldPrimary transition cursor-pointer">Services</button>
                            <button type="button" onClick={() => scrollToHomeSection('contact')} className="hover:text-emeraldPrimary transition cursor-pointer">Contact Us</button>

                            {isVendor && (
                                <button
                                    type="button"
                                    onClick={() => changeNavState({ activeTab: 'vendor-profile' })}
                                    className="text-xs bg-purple-50 hover:bg-purple-100 text-publisherPurple font-bold px-3 py-1.5 rounded-lg transition border border-publisherPurple/20 cursor-pointer">
                                    <i className="fa-solid fa-feather-pointed mr-1"></i> Vendor Portal
                                </button>
                            )}

                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => changeNavState({ activeTab: 'admin' })}
                                    className="text-xs bg-navyDark hover:bg-navyDeep text-white font-bold px-3 py-1.5 rounded-lg transition border border-goldAccent/40 cursor-pointer">
                                    <i className="fa-solid fa-user-shield mr-1 text-goldAccent"></i> Admin CRM
                                </button>
                            )}
                        </nav>

                        {/* Search Bar (Compact Desktop) */}
                        <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 w-56 focus-within:w-64 focus-within:border-emeraldPrimary focus-within:bg-white transition-all">
                            <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs mr-2"></i>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    if (activeTab !== 'store') changeNavState({ activeTab: 'store' });
                                }}
                                placeholder="Search books, authors..."
                                className="w-full text-xs bg-transparent outline-none text-slate-800"
                            />
                        </div>

                        {/* Action Items / Auth Buttons */}
                        <div className="flex items-center space-x-2.5 shrink-0">
                            {!user.isLoggedIn ? (
                                <div className="flex items-center space-x-2">
                                    <button
                                        type="button"
                                        onClick={() => openAuthModal('login')}
                                        className="text-xs font-bold text-navyDark hover:text-emeraldPrimary px-3.5 py-2.5 rounded-xl transition cursor-pointer">
                                        Sign In
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openAuthModal('register')}
                                        className="bg-emeraldPrimary hover:bg-emeraldHover text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-md shadow-emeraldPrimary/20 cursor-pointer">
                                        Get Started
                                    </button>
                                </div>
                            ) : (
                                <div className="relative flex items-center space-x-2" data-dropdown-container="profile">
                                    {!isAdmin && !isVendor && (
                                        <button
                                            type="button"
                                            onClick={() => changeNavState({ activeTab: 'reader-profile' })}
                                            className="hidden sm:flex bg-emeraldLight hover:bg-emeraldPrimary hover:text-white text-emeraldPrimary px-3 py-2 rounded-xl text-xs font-bold transition items-center cursor-pointer">
                                            <i className="fa-solid fa-book-bookmark mr-1.5"></i> My Library
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setProfileDropdown(!profileDropdown)}
                                        className="flex items-center gap-2 p-1.5 pr-3 rounded-xl border border-slate-200 hover:border-emeraldPrimary bg-slate-50 transition text-left cursor-pointer">
                                        <div className="w-8 h-8 rounded-lg bg-navyDark flex items-center justify-center text-emeraldPrimary font-extrabold text-xs shadow">
                                            {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                                        </div>
                                        <div className="hidden md:block">
                                            <div className="text-xs font-bold text-navyDark leading-tight">{user.fullName}</div>
                                            <div className="text-[9px] font-black uppercase text-emeraldPrimary">{user.role}</div>
                                        </div>
                                        <i className="fa-solid fa-chevron-down text-[10px] text-slate-400"></i>
                                    </button>

                                    {profileDropdown && (
                                        <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-slate-200 text-slate-800 rounded-2xl shadow-2xl py-2 z-50 text-xs">
                                            {!isAdmin && !isVendor && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setProfileDropdown(false); changeNavState({ activeTab: 'reader-profile' }); }}
                                                        className="w-full text-left px-4 py-2.5 hover:bg-emeraldLight text-slate-800 font-bold flex items-center gap-2 cursor-pointer">
                                                        <i className="fa-solid fa-user text-emeraldPrimary"></i> My Profile & Library
                                                    </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setProfileDropdown(false);
                                                                changeNavState({ activeTab: 'reader-profile', profileSection: 'subscription' });
                                                                setTimeout(() => {
                                                                    if (typeof window.openSubscriptionPlansFullScreen === 'function') {
                                                                        window.openSubscriptionPlansFullScreen();
                                                                    } else {
                                                                        window.dispatchEvent(
                                                                            new CustomEvent('bjain:open-profile-section', {
                                                                                detail: { section: 'subscription', fullScreen: true }
                                                                            })
                                                                        );
                                                                    }
                                                                }, 0);
                                                            }}
                                                            className="w-full text-left px-4 py-2.5 hover:bg-emeraldLight text-slate-800 font-bold flex items-center gap-2 border-b border-slate-100 cursor-pointer"
                                                        >
                                                            <i className="fa-solid fa-crown text-goldAccent"></i> Subscription Plans
                                                        </button>
                                                </>
                                            )}
                                            {isAdmin && (
                                                <button
                                                    type="button"
                                                    onClick={() => { setProfileDropdown(false); changeNavState({ activeTab: 'admin' }); }}
                                                    className="w-full text-left px-4 py-2.5 hover:bg-slate-100 text-navyDark font-bold flex items-center gap-2 border-b border-slate-100 cursor-pointer">
                                                    <i className="fa-solid fa-user-shield text-goldAccent"></i> Admin Dashboard
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-red-600 font-bold flex items-center gap-2 cursor-pointer">
                                                <i className="fa-solid fa-right-from-bracket"></i> Sign Out
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Mobile Menu Trigger */}
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="xl:hidden p-2 text-slate-700 hover:text-emeraldPrimary">
                                <i className="fa-solid fa-bars text-xl"></i>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Drawer Navigation */}
                {mobileMenuOpen && (
                    <div className="xl:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-xl text-xs">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search publications..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl mb-2"
                        />
                        <button type="button" onClick={() => { changeNavState({ activeTab: 'store' }); setMobileMenuOpen(false); }} className="block w-full text-left font-bold text-navyDark py-2">Home</button>
                        <button type="button" onClick={() => { scrollToHomeSection('catalog-section'); setMobileMenuOpen(false); }} className="block w-full text-left font-semibold text-slate-700 py-2">Book Catalog</button>
                        <button type="button" onClick={() => { scrollToHomeSection('about-us'); setMobileMenuOpen(false); }} className="block w-full text-left font-semibold text-slate-700 py-2">About Us</button>
                        <button type="button" onClick={() => { scrollToHomeSection('plans'); setMobileMenuOpen(false); }} className="block w-full text-left font-semibold text-slate-700 py-2">Plans & Pricing</button>
                        <button type="button" onClick={() => { scrollToHomeSection('services'); setMobileMenuOpen(false); }} className="block w-full text-left font-semibold text-slate-700 py-2">Services</button>
                        <button type="button" onClick={() => { scrollToHomeSection('contact'); setMobileMenuOpen(false); }} className="block w-full text-left font-semibold text-slate-700 py-2">Contact Us</button>
                        {isAdmin && (
                            <button type="button" onClick={() => { changeNavState({ activeTab: 'admin' }); setMobileMenuOpen(false); }} className="block w-full text-left font-bold text-navyDark py-2">Admin CRM Dashboard</button>
                        )}
                    </div>
                )}
            </header>

            <div className={activeTab === 'store' ? 'w-full flex-1' : 'w-full px-3 sm:px-6 lg:px-10 py-6 flex-1 space-y-6'}>
                {activeTab === 'admin' && isAdmin && (() => {
                    const masterMenuItems = [
                        { key: 'items', label: 'Items Master', icon: 'fa-box', badge: myAuthorBooks.length },
                        { key: 'plans', label: 'Plans Master', icon: 'fa-credit-card', badge: plansList.length },
                        { key: 'bundles', label: 'Bundle Master', icon: 'fa-layer-group' },
                        { key: 'single-books', label: 'Single Book Master', icon: 'fa-book-open-reader' },
                        { key: 'authors', label: 'Authors', icon: 'fa-user-pen', badge: authorsList.length },
                        { key: 'categories', label: 'Categories', icon: 'fa-tags', badge: categoriesList.length },
                        { key: 'languages', label: 'Languages', icon: 'fa-language', badge: languagesList.length },
                        { key: 'keywords', label: 'Keywords', icon: 'fa-key', badge: keywordsList.length },
                        { key: 'customers', label: 'Customers', icon: 'fa-users', badge: customersList.length },
                        { key: 'vendors', label: 'Vendor Master', icon: 'fa-user-gear', badge: vendorsList.length },
                        { key: 'platform-revenue', label: 'Platform Revenue (70%)', icon: 'fa-vault' },
                        { key: 'journals', label: 'Journal Master', icon: 'fa-newspaper', badge: storeJournals.length },
                        { key: 'messages', label: 'Support Messages', icon: 'fa-envelope', badge: contactMessages.length }
                    ];

                    const searchedData = currentMasterData.filter(item => {
                        if (!adminSearchTerm.trim()) return true;
                        const q = adminSearchTerm.toLowerCase();
                        return String(item.id || '').toLowerCase().includes(q) ||
                            String(item.name || '').toLowerCase().includes(q) ||
                            String(item.desc || '').toLowerCase().includes(q) ||
                            String(item.raw?.vendorName || item.raw?.VendorName || '').toLowerCase().includes(q) ||
                            String(item.emailId || '').toLowerCase().includes(q);
                    });

                    const totalPages = Math.max(1, Math.ceil(searchedData.length / rowsPerPage));
                    const safePage = Math.min(currentPage, totalPages);
                    const paginatedData = searchedData.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);
                    const pendingBooksCount = myAuthorBooks.filter(b => !b.isPublished).length;

                    return (
                        <div className="w-full flex flex-col lg:flex-row gap-5 items-start">

                            {/* MOBILE OVERLAY BACKDROP */}
                            {adminSidebarOpen && (
                                <div
                                    onClick={() => setAdminSidebarOpen(false)}
                                    className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
                                />
                            )}

                            {/* LEFT INDUSTRY SIDEBAR */}
                            <aside className={`fixed lg:sticky top-0 lg:top-24 left-0 z-50 lg:z-20 h-full lg:h-[calc(100vh-7rem)] w-72 lg:w-64 shrink-0 bg-[#0B1325] text-white lg:rounded-2xl shadow-xl border border-slate-800 flex flex-col transition-transform duration-300 ${adminSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
                                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-lg bg-[#00A884]/20 border border-[#00A884]/40 flex items-center justify-center text-[#00A884]">
                                            <i className="fa-solid fa-shield-halved text-sm"></i>
                                        </div>
                                        <div>
                                            <span className="text-xs font-black tracking-wide uppercase block text-white">Admin Console</span>
                                            <span className="text-[10px] text-[#D4AF37] font-bold">BJainRx Enterprise</span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setAdminSidebarOpen(false)}
                                        className="lg:hidden text-slate-400 hover:text-white p-1.5">
                                        <i className="fa-solid fa-xmark text-base"></i>
                                    </button>
                                </div>

                                <div className="flex-1 overflow-y-auto p-3 space-y-1">
                                    <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                        Master Modules
                                    </div>
                                    {masterMenuItems.map(m => {
                                        const isActive = selectedMaster === m.key;
                                        return (
                                            <button
                                                key={m.key}
                                                type="button"
                                                onClick={() => {
                                                    changeNavState({
                                                        selectedMaster: m.key,
                                                        bookPageMode: 'list',
                                                        authorPageMode: 'list',
                                                        categoryPageMode: 'list',
                                                        languagePageMode: 'list',
                                                        planPageMode: 'list'
                                                    });
                                                    setAdminSidebarOpen(false);
                                                }}
                                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${isActive
                                                    ? 'bg-[#00A884] text-white shadow-md shadow-[#00A884]/20'
                                                    : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
                                                <span className="flex items-center gap-2.5 truncate">
                                                    <i className={`fa-solid ${m.icon} w-4 text-center ${isActive ? 'text-white' : 'text-slate-400'}`}></i>
                                                    <span className="truncate">{m.label}</span>
                                                </span>
                                                {m.badge !== undefined && (
                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'}`}>
                                                        {m.badge}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </aside>

                            {/* RIGHT MAIN WORKSPACE */}
                            <div className="flex-1 min-w-0 w-full space-y-5">

                                {/* TOP HEADER BAR */}
                                <div className="bg-gradient-to-r from-[#0B1325] via-[#132240] to-[#0B1325] text-white p-4 sm:p-6 rounded-2xl shadow-md border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setAdminSidebarOpen(true)}
                                            className="lg:hidden bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-xl border border-white/15 cursor-pointer">
                                            <i className="fa-solid fa-bars text-base"></i>
                                        </button>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h1 className="text-lg sm:text-2xl font-black tracking-tight">Admin Dashboard</h1>
                                                <span className="hidden sm:inline-block bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                                                    CRM Control
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-300 mt-0.5">Manage catalog, masters, approvals, and revenue in real time.</p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            window.clearApiCache();
                                            Promise.allSettled([fetchAuthorBooks(), fetchCustomersMaster(), fetchAuthorsMaster(), fetchCategories(), fetchPlansMaster()]);
                                            triggerToast("Dashboard data refreshed!");
                                        }}
                                        className="bg-white/10 hover:bg-[#00A884] text-white font-bold px-4 py-2 rounded-xl text-xs border border-white/15 transition flex items-center gap-2 cursor-pointer self-end sm:self-auto">
                                        <i className="fa-solid fa-arrows-rotate"></i> Sync Live Data
                                    </button>
                                </div>

                                {/* RESPONSIVE KPI SUMMARY CARDS */}
                                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                                    <div onClick={() => changeNavState({ selectedMaster: 'items', bookPageMode: 'list' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-[#00A884] transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Total Books</span>
                                            <div className="text-xl sm:text-2xl font-black text-[#0B1325] mt-0.5">{myAuthorBooks.length}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#00A884] flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-book"></i>
                                        </div>
                                    </div>

                                    <div onClick={() => changeNavState({ selectedMaster: 'items', bookPageMode: 'list' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-500 transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Pending Approval</span>
                                            <div className="text-xl sm:text-2xl font-black text-amber-600 mt-0.5">{pendingBooksCount}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-clock"></i>
                                        </div>
                                    </div>

                                    <div onClick={() => changeNavState({ selectedMaster: 'authors', authorPageMode: 'list' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-500 transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Authors</span>
                                            <div className="text-xl sm:text-2xl font-black text-[#0B1325] mt-0.5">{authorsList.length}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-user-pen"></i>
                                        </div>
                                    </div>

                                    <div onClick={() => changeNavState({ selectedMaster: 'customers' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-purple-500 transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Readers / Users</span>
                                            <div className="text-xl sm:text-2xl font-black text-[#0B1325] mt-0.5">{customersList.length}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-users"></i>
                                        </div>
                                    </div>
                                </div>

                                {/* ACTION TOOLBAR + LIVE SEARCH BAR */}
                                {selectedMaster !== 'vendors' && selectedMaster !== 'journals' && selectedMaster !== 'platform-revenue' && (
                                    <div className="w-full bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span className="text-xs font-black uppercase text-[#0B1325] flex items-center gap-1.5 mr-1">
                                                <i className="fa-solid fa-list-check text-[#00A884]"></i> {currentHeaderConfig.title}
                                            </span>

                                            {selectedMaster !== 'bundles' && selectedMaster !== 'customers' && selectedMaster !== 'single-books' && selectedMaster !== 'messages' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (selectedMaster === 'items') changeNavState({ bookPageMode: 'add-book-page' });
                                                        else if (selectedMaster === 'authors') changeNavState({ authorPageMode: 'add-author-page' });
                                                        else if (selectedMaster === 'categories') changeNavState({ categoryPageMode: 'add-category-page' });
                                                        else if (selectedMaster === 'languages') changeNavState({ languagePageMode: 'add-language-page' });
                                                        else if (selectedMaster === 'plans') changeNavState({ planPageMode: 'add-plan-page' });
                                                        else setShowAddModal(true);
                                                    }}
                                                    className="bg-[#00A884] hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-plus"></i> {currentHeaderConfig.buttonText}
                                                </button>
                                            )}

                                            {selectedMaster === 'items' && (
                                                <button type="button" onClick={() => changeNavState({ bookPageMode: 'bulk-grid-page' })} className="bg-[#0B1325] hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel text-[#00A884]"></i> Bulk Upload Books
                                                </button>
                                            )}
                                            {selectedMaster === 'authors' && (
                                                <button type="button" onClick={() => changeNavState({ authorPageMode: 'bulk-author-grid-page' })} className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel"></i> Bulk Upload Authors
                                                </button>
                                            )}
                                            {selectedMaster === 'categories' && (
                                                <button type="button" onClick={() => changeNavState({ categoryPageMode: 'bulk-category-grid-page' })} className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel"></i> Bulk Upload Categories
                                                </button>
                                            )}
                                            {selectedMaster === 'languages' && (
                                                <button type="button" onClick={() => changeNavState({ languagePageMode: 'bulk-language-grid-page' })} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel"></i> Bulk Upload Languages
                                                </button>
                                            )}

                                            {selectedMasterIds.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteConfirmModal({
                                                        show: true,
                                                        id: null,
                                                        ids: selectedMasterIds,
                                                        title: `${selectedMasterIds.length} Selected Record(s)`,
                                                        type: selectedMaster
                                                    })}
                                                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-trash-can"></i> Delete ({selectedMasterIds.length})
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                                            <div className="relative flex-1 sm:w-56">
                                                <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
                                                <input
                                                    type="text"
                                                    value={adminSearchTerm}
                                                    onChange={e => { setAdminSearchTerm(e.target.value); setCurrentPage(1); }}
                                                    placeholder={`Filter ${selectedMaster}...`}
                                                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#00A884] focus:bg-white font-medium"
                                                />
                                            </div>

                                            <select
                                                value={rowsPerPage}
                                                onChange={e => setRowsPerPage(Number(e.target.value))}
                                                className="border border-slate-200 rounded-xl px-3 py-2 font-bold bg-slate-50 outline-none cursor-pointer">
                                                <option value={5}>5 / page</option>
                                                <option value={10}>10 / page</option>
                                                <option value={25}>25 / page</option>
                                                <option value={50}>50 / page</option>
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {/* SUB-PAGES & MASTER COMPONENTS */}
                                {(selectedMaster === 'vendors') ? (
                                    VendorMasterComp ? <VendorMasterComp booksList={myAuthorBooks} triggerToast={triggerToast} isVendorSelfView={false} /> : <div>Vendor Master Component Not Loaded</div>
                                ) : (selectedMaster === 'journals') ? (
                                    JournalMasterComp ? <JournalMasterComp categoriesList={categoriesList} languagesList={languagesList} authorsList={authorsList} vendorsList={vendorsList} triggerToast={triggerToast} /> : <div className="p-6 text-center font-bold">Journal Master Component Not Loaded</div>
                                ) : (selectedMaster === 'platform-revenue') ? (
                                    PlatformRevenueMasterComp ? <PlatformRevenueMasterComp triggerToast={triggerToast} /> : <div className="p-6 text-center font-bold">Platform Revenue Component Not Loaded</div>
                                ) : (selectedMaster === 'items' && bookPageMode === 'add-book-page') ? (
                                    AddBookFormComp ? (
                                        <AddBookFormComp
                                            categoriesList={categoriesList}
                                            languagesList={languagesList}
                                            authorsList={authorsList}
                                            vendorsList={vendorsList}
                                            onOpenAddCategoryModal={() => setShowAddCategoryModal(true)}
                                            onOpenAddLanguageModal={() => setShowAddLanguageModal(true)}
                                            onOpenAddAuthorModal={() => setShowAddAuthorModal(true)}
                                            setShowAddCategoryModal={setShowAddCategoryModal}
                                            setShowAddLanguageModal={setShowAddLanguageModal}
                                            setShowAddAuthorModal={setShowAddAuthorModal}
                                            onSuccess={(msg) => { triggerToast(msg); fetchAuthorBooks(); fetchStoreBooks(); window.history.back(); }}
                                            onCancel={() => window.history.back()}
                                        />
                                    ) : null
                                ) : selectedMaster === 'items' && bookPageMode === 'bulk-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ bookPageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer">
                                                <i className="fa-solid fa-arrow-left"></i>
                                            </button>
                                            <h3 className="text-lg sm:text-xl font-bold text-[#0d233a]">Excel-Style Bulk Upload Page</h3>
                                        </div>
                                        <BulkGridFormContainer
                                            categoriesList={categoriesList}
                                            languagesList={languagesList}
                                            authorsList={authorsList}
                                            vendorsList={vendorsList}
                                            onSuccess={async (msg) => { triggerToast(msg); await fetchAuthorBooks(); await fetchStoreBooks(); changeNavState({ bookPageMode: 'list' }); }}
                                            onCancel={() => changeNavState({ bookPageMode: 'list' })}
                                        />
                                    </div>
                                ) : selectedMaster === 'items' && bookPageMode === 'edit-book-page' ? (
                                    EditBookFormComp ? (
                                        <EditBookFormComp
                                            editingBook={editingBook}
                                            languagesList={languagesList}
                                            onSuccess={(msg) => { triggerToast(msg); setEditingBook(null); fetchAuthorBooks(); fetchStoreBooks(); window.history.back(); }}
                                            onCancel={() => { setEditingBook(null); window.history.back(); }}
                                        />
                                    ) : null
                                                    ) : selectedMaster === 'plans' ? (
                                                            <PlanMaster
                                                                booksList={myAuthorBooks}
                                                                initialEditingPlan={editingPlan}
                                                                onClearEditingPlan={() => setEditingPlan(null)}
                                                                onPlanSaved={handlePlanSavedSuccess}
                                                                triggerToast={triggerToast}
                                                            />
                                ) : selectedMaster === 'bundles' ? (
                                    typeof window.BundleMaster !== 'undefined' ? <window.BundleMaster triggerToast={triggerToast} /> : <BundleMaster triggerToast={triggerToast} />
                                ) : selectedMaster === 'single-books' ? (
                                    typeof window.SingleBookMaster !== 'undefined' ? <window.SingleBookMaster triggerToast={triggerToast} /> : <div className="p-6 bg-amber-50 border border-amber-300 rounded text-amber-900 font-bold text-xs">Single Book Master not loaded.</div>
                                ) : selectedMaster === 'categories' && categoryPageMode === 'add-category-page' ? (
                                    AddCategoryFormComp ? <AddCategoryFormComp onSuccess={(msg) => { triggerToast(msg); fetchCategories(); window.history.back(); }} onCancel={() => window.history.back()} /> : null
                                ) : selectedMaster === 'categories' && categoryPageMode === 'edit-category-page' ? (
                                    EditCategoryFormComp ? <EditCategoryFormComp editingCategory={editingCategory} onSuccess={(msg) => { triggerToast(msg); setEditingCategory(null); fetchCategories(); window.history.back(); }} onCancel={() => { setEditingCategory(null); window.history.back(); }} /> : null
                                ) : selectedMaster === 'categories' && categoryPageMode === 'bulk-category-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ categoryPageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer"><i className="fa-solid fa-arrow-left"></i></button>
                                            <h3 className="text-lg font-bold text-[#0d233a]">Bulk Upload Categories</h3>
                                        </div>
                                        <BulkCategoryGridContainer onSuccess={async (msg) => { triggerToast(msg); await fetchCategories(); changeNavState({ categoryPageMode: 'list' }); }} onCancel={() => changeNavState({ categoryPageMode: 'list' })} />
                                    </div>
                                ) : selectedMaster === 'languages' && languagePageMode === 'add-language-page' ? (
                                    AddLanguageFormComp ? <AddLanguageFormComp onSuccess={(msg) => { triggerToast(msg); fetchLanguagesMaster(); window.history.back(); }} onCancel={() => window.history.back()} /> : null
                                ) : selectedMaster === 'languages' && languagePageMode === 'edit-language-page' ? (
                                    EditLanguageFormComp ? <EditLanguageFormComp editingLanguage={editingLanguage} onSuccess={(msg) => { triggerToast(msg); setEditingLanguage(null); fetchLanguagesMaster(); window.history.back(); }} onCancel={() => { setEditingLanguage(null); window.history.back(); }} /> : null
                                ) : selectedMaster === 'languages' && languagePageMode === 'bulk-language-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ languagePageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer"><i className="fa-solid fa-arrow-left"></i></button>
                                            <h3 className="text-lg font-bold text-[#0d233a]">Bulk Upload Languages</h3>
                                        </div>
                                        <BulkLanguageGridContainer onSuccess={async (msg) => { triggerToast(msg); await fetchLanguagesMaster(); changeNavState({ languagePageMode: 'list' }); }} onCancel={() => changeNavState({ languagePageMode: 'list' })} />
                                    </div>
                                ) : selectedMaster === 'authors' && authorPageMode === 'bulk-author-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ authorPageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer"><i className="fa-solid fa-arrow-left"></i></button>
                                            <h3 className="text-lg font-bold text-[#0d233a]">Bulk Upload Authors</h3>
                                        </div>
                                        <BulkAuthorGridContainer onSuccess={async (msg) => { triggerToast(msg); await fetchAuthorsMaster(); changeNavState({ authorPageMode: 'list' }); }} onCancel={() => changeNavState({ authorPageMode: 'list' })} />
                                    </div>
                                ) : selectedMaster === 'customers' && selectedCustomerForProfile ? (() => {
                                    const ReaderProfileComp = window.EmbeddedReaderProfile;
                                    return (
                                        <div className="space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
                                                <div className="text-xs sm:text-sm font-semibold text-slate-700">
                                                    Admin View • Customer Profile:{' '}
                                                    <span className="text-[#0b5d3b] font-bold">
                                                        {selectedCustomerForProfile.custName || selectedCustomerForProfile.fullName || selectedCustomerForProfile.name || 'Customer'}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedCustomerForProfile(null)}
                                                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                                                    ← Back to Customers Table
                                                </button>
                                            </div>

                                            {typeof ReaderProfileComp === 'function' && (
                                                <ReaderProfileComp
                                                    user={user}
                                                    targetCustomer={selectedCustomerForProfile}
                                                    onCloseAdminView={() => setSelectedCustomerForProfile(null)}
                                                    triggerToast={triggerToast}
                                                    onOpenBook={(bookObj) => {
                                                        saveReadingProgressToBackend(bookObj, bookObj?.initialPage || 1);
                                                        window.history.pushState({ modal: 'reader' }, '');
                                                        setSelectedBookForDrm(bookObj);
                                                    }}
                                                    onGoHome={() => setSelectedCustomerForProfile(null)}
                                                    onLogout={() => setSelectedCustomerForProfile(null)}
                                                />
                                            )}
                                        </div>
                                    );
                                })() : (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                            <h3 className="text-sm sm:text-base font-black text-[#0B1325] capitalize flex items-center gap-2">
                                                <i className="fa-solid fa-table-list text-[#00A884]"></i>
                                                <span>{selectedMaster} Directory ({searchedData.length})</span>
                                            </h3>
                                            <span className="text-xs font-bold text-slate-500">
                                                Page {safePage} of {totalPages}
                                            </span>
                                        </div>

                                        {/* MOBILE CARD VIEW */}
                                        <div className="grid grid-cols-1 gap-3 md:hidden">
                                            {paginatedData.map((item, idx) => (
                                                <div
                                                    key={idx}
                                                    onClick={() => {
                                                        if (selectedMaster === 'customers') handleOpenCustomerProfileView(item);
                                                    }}
                                                    className={`p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 ${selectedMaster === 'customers' ? 'cursor-pointer hover:border-[#00A884]' : ''}`}>
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <span className="text-[10px] font-mono font-bold text-indigo-600 block truncate max-w-[200px]">{item.id}</span>
                                                            <h4 className="font-black text-sm text-[#0B1325]">{item.name}</h4>
                                                        </div>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedMasterIds.includes(item.id)}
                                                            onClick={e => e.stopPropagation()}
                                                            onChange={() => handleSelectSingleMasterRow(item.id)}
                                                            className="w-4 h-4 accent-[#00A884]"
                                                        />
                                                    </div>
                                                    <p className="text-xs text-slate-600 line-clamp-2">{item.desc}</p>
                                                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3 text-xs font-bold" onClick={e => e.stopPropagation()}>
                                                        {selectedMaster === 'items' && item.raw && (
                                                            <>
                                                                <button type="button" onClick={() => handleOpenPdfModal(item.raw)} className="text-purple-700"><i className="fa-solid fa-file-pdf text-red-600 mr-1"></i>PDF</button>
                                                                {!item.isPublished && (
                                                                    <button type="button" onClick={() => handleApproveBook(item.raw, item.name)} className="text-emerald-700"><i className="fa-solid fa-check mr-1"></i>Approve</button>
                                                                )}
                                                            </>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteConfirmModal({ show: true, id: item.id, ids: [], title: item.name, type: selectedMaster })}
                                                            className="text-red-600">
                                                            <i className="fa-solid fa-trash mr-1"></i>Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* DESKTOP COMPACT TABLE */}
                                        <div className="hidden md:block overflow-x-auto w-full border border-slate-200 rounded-xl">
                                            <table className="w-full text-left text-slate-800 text-xs border-collapse">
                                                <thead className="bg-slate-100 text-slate-700 uppercase border-b font-extrabold sticky top-0 z-10">
                                                    <tr>
                                                        <th className="p-3 w-10 text-center">
                                                            <input type="checkbox" checked={isAllSelected} onChange={(e) => handleSelectAllMasterRows(e, paginatedData)} className="w-4 h-4 cursor-pointer accent-[#00A884]" />
                                                        </th>
                                                        <th className="p-3 whitespace-nowrap">Code / ID</th>
                                                        <th className="p-3 whitespace-nowrap">Name</th>
                                                        {selectedMaster === 'messages' ? (
                                                            <>
                                                                <th className="p-3">Email Address</th>
                                                                <th className="p-3">Category</th>
                                                                <th className="p-3">Message</th>
                                                                <th className="p-3">Date</th>
                                                                <th className="p-3">Status</th>
                                                            </>
                                                        ) : selectedMaster === 'customers' ? (
                                                            <>
                                                                <th className="p-3">Mobile</th>
                                                                <th className="p-3">Email</th>
                                                                <th className="p-3">State</th>
                                                            </>
                                                        ) : selectedMaster === 'items' ? (
                                                            <>
                                                                <th className="p-3">Category</th>
                                                                <th className="p-3">Author</th>
                                                                <th className="p-3">Vendor Name</th>
                                                                <th className="p-3">Language</th>
                                                                <th className="p-3">Price</th>
                                                                <th className="p-3">Pages</th>
                                                                <th className="p-3">Status</th>
                                                            </>
                                                        ) : (
                                                            <th className="p-3">Details</th>
                                                        )}
                                                        <th className="p-3 text-right sticky right-0 bg-slate-100 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.1)]">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedData.map((item, index) => {
                                                        const isChecked = selectedMasterIds.includes(item.id);
                                                        return (
                                                            <tr
                                                                key={index}
                                                                onClick={() => {
                                                                    if (selectedMaster === 'items' && item.raw) handleOpenEditBook(item.raw);
                                                                    else if (selectedMaster === 'plans' && item.raw) handleOpenEditPlan(item.raw);
                                                                    else if (selectedMaster === 'categories' && item.raw) handleOpenEditCategoryPage(item.raw);
                                                                    else if (selectedMaster === 'languages' && item.raw) handleOpenEditLanguagePage(item.raw);
                                                                    else if (selectedMaster === 'keywords' && item.raw) handleOpenEditKeyword(item.raw);
                                                                    else if (selectedMaster === 'authors' && item.raw) handleOpenEditAuthorPage(item.raw);
                                                                    else if (selectedMaster === 'customers') handleOpenCustomerProfileView(item);
                                                                }}
                                                                className={`hover:bg-emerald-50/50 cursor-pointer transition ${isChecked ? 'bg-amber-50/60' : 'bg-white'}`}>
                                                                <td className="p-3 text-center" onClick={e => e.stopPropagation()}>
                                                                    <input type="checkbox" checked={isChecked} onChange={() => handleSelectSingleMasterRow(item.id)} className="w-4 h-4 cursor-pointer accent-[#00A884]" />
                                                                </td>
                                                                <td className="p-3 font-mono font-bold text-indigo-600 max-w-[130px] truncate" title={item.id}>{item.id}</td>
                                                                <td className="p-3 font-bold text-slate-900 max-w-[200px] truncate" title={item.name}>{item.name}</td>
                                                                {selectedMaster === 'messages' && item.raw ? (
                                                                    <>
                                                                        <td className="p-3 font-semibold text-blue-700 whitespace-nowrap">{item.raw.emailAddress}</td>
                                                                        <td className="p-3 font-bold text-amber-700 whitespace-nowrap">{item.raw.inquiryCategory}</td>
                                                                        <td className="p-3 max-w-xs truncate" title={item.raw.messageText}>{item.raw.messageText}</td>
                                                                        <td className="p-3 whitespace-nowrap text-slate-500">
                                                                            {new Date(item.raw.createdAt).toLocaleDateString('en-IN')}
                                                                        </td>
                                                                        <td className="p-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                                                            <button
                                                                                type="button"
                                                                                onClick={async () => {
                                                                                    await fetch(`/api/contactmessages/${item.id}/resolve`, { method: 'PUT' });
                                                                                    fetchContactMessages();
                                                                                }}
                                                                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer ${item.raw.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                                                                {item.raw.status}
                                                                            </button>
                                                                        </td>
                                                                    </>
                                                                ) : selectedMaster === 'customers' ? (
                                                                    <>
                                                                        <td className="p-3">{item.mobileNo}</td>
                                                                        <td className="p-3">{item.emailId}</td>
                                                                        <td className="p-3">{item.state}</td>
                                                                    </>
                                                                ) : selectedMaster === 'items' && item.raw ? (
                                                                    <>
                                                                        <td className="p-3 font-bold text-amber-700 whitespace-nowrap">{getBookCategoryName(item.raw)}</td>
                                                                        <td className="p-3 font-bold text-blue-700 whitespace-nowrap">{item.raw.extractedAuthorName || item.raw.authorName || 'Dr. Samuel Hahnemann'}</td>
                                                                        <td className="p-3 font-bold text-purple-700 whitespace-nowrap">{item.raw.vendorName || item.raw.VendorName || 'In-House (B. Jain)'}</td>
                                                                        <td className="p-3 whitespace-nowrap">{item.raw.language || 'English'}</td>
                                                                        <td className="p-3 font-black text-emerald-700 whitespace-nowrap">₹{item.raw.price ?? item.raw.Price}</td>
                                                                        <td className="p-3 font-semibold whitespace-nowrap">{item.raw.noOfPages || 1}</td>
                                                                        <td className="p-3 whitespace-nowrap">
                                                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${item.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                                                                {item.isPublished ? 'Live' : 'Pending'}
                                                                            </span>
                                                                        </td>
                                                                    </>
                                                                ) : (
                                                                    <td className="p-3 text-slate-600">{item.desc}</td>
                                                                )}

                                                                <td className="p-3 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)] space-x-2" onClick={e => e.stopPropagation()}>
                                                                    {selectedMaster === 'items' && item.raw && (
                                                                        <>
                                                                            <button type="button" onClick={() => handleOpenPdfModal(item.raw)} className="text-purple-600 hover:underline font-bold cursor-pointer">
                                                                                <i className="fa-solid fa-file-pdf text-red-600 mr-1"></i>PDF
                                                                            </button>
                                                                            {!item.isPublished && (
                                                                                <button type="button" onClick={() => handleApproveBook(item.raw, item.name)} className="text-emerald-600 hover:underline font-bold cursor-pointer">
                                                                                    <i className="fa-solid fa-check mr-1"></i>Approve
                                                                                </button>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setDeleteConfirmModal({ show: true, id: item.id, ids: [], title: item.name, type: selectedMaster })}
                                                                        className="text-red-600 hover:underline font-bold cursor-pointer">
                                                                        <i className="fa-solid fa-trash mr-1"></i>Delete
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* PAGINATION CONTROLS */}
                                        {searchedData.length > 0 && (
                                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-600">
                                                <span>
                                                    Showing <strong>{(safePage - 1) * rowsPerPage + 1}</strong> to <strong>{Math.min(safePage * rowsPerPage, searchedData.length)}</strong> of <strong>{searchedData.length}</strong> entries
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={safePage <= 1}
                                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                                        className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                                                        ← Prev
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={safePage >= totalPages}
                                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                                        className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                                                        Next →
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {activeTab === 'vendor-profile' && isVendor && (
                    VendorMasterComp ? (
                        <VendorMasterComp
                            booksList={storeBooks}
                            triggerToast={triggerToast}
                            isVendorSelfView={true}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Vendor Profile...</div>
                )}

                {activeTab === 'reader-profile' && user.isLoggedIn && (
                    window.EmbeddedReaderProfile ? (
                        <EmbeddedReaderProfile
                            user={user}
                            forceProfileOnboarding={forceProfileOnboarding}
                            onOnboardingDone={() => setForceProfileOnboarding(false)}
                            triggerToast={triggerToast}
                            onOpenBook={handleReadAccess}
                            onOpenBookCheckout={(bk) => {
                                if (typeof handleOpenSingleBookCheckoutWithSuggestion === 'function') {
                                    handleOpenSingleBookCheckoutWithSuggestion(bk);
                                } else {
                                    setPendingBookForPlan(bk);
                                    changeNavState({ activeTab: 'user-plans' });
                                }
                            }}
                            onGoHome={() => changeNavState({ activeTab: 'home' })}
                            onLogout={handleLogout}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Reader Profile...</div>
                )}

                {activeTab === 'user-plans' && (
                    window.UserPlansPage ? (
                        <window.UserPlansPage
                            user={user}
                            pendingBook={pendingBookForPlan}
                            triggerToast={triggerToast}
                            onOpenCheckout={(planObj) => {
                                setSelectedCheckoutPlan(planObj || null);
                                changeNavState({ activeTab: 'subscription-checkout' });
                            }}
                            onOpenSubscriptionManagement={() => changeNavState({ activeTab: 'subscription-management' })}
                            onCompleteAccess={(bookToOpen) => {
                                setHasEverPurchasedPlan(true);
                                setPendingBookForPlan(null);
                                changeNavState({ activeTab: 'store' });
                                if (bookToOpen) {
                                    saveReadingProgressToBackend(bookToOpen, 1);
                                    setSelectedBookForDrm(bookToOpen);
                                }
                            }}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Plans Component...</div>
                )}

                
                {activeTab === 'subscription-checkout' && (
                    typeof window.SubscriptionCheckoutPage === 'function' ? (
                        <window.SubscriptionCheckoutPage
                            user={user}
                            selectedPlanInput={checkoutContext?.item || selectedCheckoutPlan}
                            onBackToStore={() => {
                                const raw = checkoutContext?.item?.raw;
                                if (raw && (checkoutContext?.type === 'single-book' || checkoutContext?.type === 'bundle')) {
                                    if (typeof setSingleBookCheckoutModal === 'function') {
                                        setSingleBookCheckoutModal(raw);
                                    }
                                }
                                if (typeof changeNavState === 'function') {
                                    changeNavState({ activeTab: 'store' });
                                }
                                if (typeof setActiveTab === 'function') {
                                    setActiveTab('store');
                                }
                            }}
                            onSubscriptionActivated={async () => {
                                if (typeof setHasEverPurchasedPlan === 'function') {
                                    setHasEverPurchasedPlan(true);
                                }

                                if (checkoutContext?.type === 'single-book' && checkoutContext?.item?.raw) {
                                    const bk = checkoutContext.item.raw;
                                    await fetch('/api/single-book/purchase', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                            bookId: bk.id || bk.Id || bk.bookId,
                                            validityDays: checkoutContext.validityDays || 365
                                        })
                                    }).catch(() => null);
                                    if (typeof saveReadingProgressToBackend === 'function') {
                                        saveReadingProgressToBackend(bk, 1);
                                    }
                                    if (typeof setSelectedBookForDrm === 'function') {
                                        setSelectedBookForDrm(bk);
                                    }
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'store' });
                                    }
                                    if (typeof setActiveTab === 'function') {
                                        setActiveTab('store');
                                    }
                                    return;
                                }

                                if (checkoutContext?.type === 'bundle' && checkoutContext?.item?.raw) {
                                    const bnd = checkoutContext.item.raw;
                                    await fetch('/api/single-book/purchase-bundle', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                            bundleId: bnd.bundleId || bnd.id || bnd.Id,
                                            currentBookId: bnd.currentBookId || null,
                                            validityDays: checkoutContext.validityDays || 365
                                        })
                                    }).catch(() => null);
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'store' });
                                    }
                                    if (typeof setActiveTab === 'function') {
                                        setActiveTab('store');
                                    }
                                    return;
                                }

                                const bookToOpen = pendingBookForPlan;
                                if (typeof setPendingBookForPlan === 'function') {
                                    setPendingBookForPlan(null);
                                }
                                if (bookToOpen) {
                                    if (typeof saveReadingProgressToBackend === 'function') {
                                        saveReadingProgressToBackend(bookToOpen, 1);
                                    }
                                    if (typeof setSelectedBookForDrm === 'function') {
                                        setSelectedBookForDrm(bookToOpen);
                                    }
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'store' });
                                    }
                                    if (typeof setActiveTab === 'function') {
                                        setActiveTab('store');
                                    }
                                }
                            }}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Checkout...</div>
                )}

                {activeTab === 'subscription-management' && (
                    typeof window.SubscriptionManagementPage === 'function' ? (
                        <window.SubscriptionManagementPage
                            user={user}
                            triggerToast={triggerToast}
                            onChangeOrUpgradePlan={() => changeNavState({ activeTab: 'subscription-checkout' })}
                            onBackToStore={() => changeNavState({ activeTab: 'store' })}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Subscription Management...</div>
                )}
                {activeTab === 'auth' && (
                    window.AuthPortalPage ? (
                        <window.AuthPortalPage
                            authMode={authMode}
                            setAuthMode={setAuthMode}
                            emailInput={emailInput}
                            setEmailInput={setEmailInput}
                            passwordInput={passwordInput}
                            setPasswordInput={setPasswordInput}
                            fullNameInput={fullNameInput}
                            setFullNameInput={setFullNameInput}
                            selectedRoleInput={selectedRoleInput}
                            setSelectedRoleInput={setSelectedRoleInput}
                            forgotEmailInput={forgotEmailInput}
                            setForgotEmailInput={setForgotEmailInput}
                            newPasswordInput={newPasswordInput}
                            setNewPasswordInput={setNewPasswordInput}
                            confirmPasswordInput={confirmPasswordInput}
                            setConfirmPasswordInput={setConfirmPasswordInput}
                            authError={authError}
                            setAuthError={setAuthError}
                            authSuccessMsg={authSuccessMsg}
                            setAuthSuccessMsg={setAuthSuccessMsg}
                            authLoading={authLoading}
                            handleAuthSubmit={handleAuthSubmit}
                            handleForgotPasswordSubmit={handleForgotPasswordSubmit}
                            onBackToStore={() => openStandalonePage('store')}
                        />
                    ) : <div className="p-8 text-center font-bold">Loading...</div>
                )}

                {activeTab === 'my-library' && (
                    <div className="min-h-[calc(100vh-115px)] bg-[#F8FAF9] py-8 px-4 sm:px-8">
                        {/* Apna User Library component / JSX yahan rakhein */}
                    </div>
                )}

                {activeTab === 'user-profile' && (
                    <div className="min-h-[calc(100vh-115px)] bg-[#F8FAF9] py-8 px-4 sm:px-8">
                        {/* Apna User Profile component / JSX yahan rakhein */}
                    </div>
                )}

                {activeTab === 'book-plans' && (
                    <div className="min-h-[calc(100vh-115px)] bg-[#F8FAF9] py-8 px-4 sm:px-8">
                        {/* Selected book (selectedPlanBook) ke plans ka JSX yahan rakhein */}
                    </div>
                )}

                {activeTab === 'store' && (
                    <main className="w-full overflow-x-hidden">
                        <Hero3DBannerShowcase
                            storeBooks={storeBooks}
                            getBookAuthorName={getBookAuthorName}
                            getBookCategoryName={getBookCategoryName}
                            handleReadAccess={handleReadAccess}
                            searchQuery={searchQuery}
                            setSearchQuery={setSearchQuery}
                            setSelectedCategoryFilter={setSelectedCategoryFilter}
                            scrollToHomeSection={scrollToHomeSection}
                            user={user}
                            isAdmin={isAdmin}
                            setSelectedRoleInput={setSelectedRoleInput}
                            openAuthModal={openAuthModal}
                            changeNavState={changeNavState}
                            searchFieldMode={searchFieldMode}
                            setSearchFieldMode={setSearchFieldMode}
                            selectedCategoryFilter={selectedCategoryFilter}
                            categoriesList={categoriesList}
                            extractBookIsbn={extractBookIsbn}
                            isListeningVoice={isListeningVoice}
                            voiceSearchNotice={voiceSearchNotice}
                            handleToggleVoiceSearch={handleToggleVoiceSearch}
                        />

                        {/* Baaki store sections (Categories, Catalog, About, Plans, Services, etc.) */}
                        {/* ... */}
                    

                        {/* CATEGORIES HIGHLIGHT SECTION */}
                        <section id="categories" className="py-12 sm:py-16 bg-white border-b border-slate-200">
                            <div className="w-full px-4 sm:px-8 lg:px-12">
                                <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
                                    <div>
                                        <span className="text-xs font-bold uppercase tracking-wider text-emeraldPrimary">Curated Library</span>
                                        <h2 className="text-2xl sm:text-3xl font-extrabold text-navyDark mt-1">Explore Homeopathy Book Categories</h2>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setSelectedCategoryFilter('All'); scrollToHomeSection('catalog-section'); }}
                                        className="text-xs font-bold text-emeraldPrimary hover:text-emeraldHover flex items-center gap-1 cursor-pointer self-start sm:self-auto">
                                        <span>Show All Categories ({storeBooks.length})</span>
                                        <i className="fa-solid fa-arrow-right text-[10px]"></i>
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
                                    {[
                                        { title: 'Materia Medica', desc: 'Detailed remedy pictures, keynotes, and clinical provings.', icon: 'fa-pills', bg: 'bg-emeraldLight', text: 'text-emeraldPrimary' },
                                        { title: 'Repertory', desc: 'Kent, Synthesis, Boenninghausen, and modern rubrics.', icon: 'fa-list-check', bg: 'bg-amber-50', text: 'text-amber-600' },
                                        { title: 'Organon', desc: 'Hahnemannian principles, chronic miasms, and philosophy.', icon: 'fa-book-journal-whills', bg: 'bg-blue-50', text: 'text-blue-600' },
                                        { title: 'Clinical', desc: 'Specialized clinical therapeutics, oncology, and pediatrics.', icon: 'fa-stethoscope', bg: 'bg-purple-50', text: 'text-purple-600' },
                                        { title: 'Pharmacy', desc: 'Potentisation scales, drug preparation, and pharmacopoeia.', icon: 'fa-vial', bg: 'bg-teal-50', text: 'text-teal-600' }
                                    ].map((cat, idx) => {
                                        const count = storeBooks.filter(b =>
                                            getBookCategoryName(b).toLowerCase().includes(cat.title.toLowerCase())
                                        ).length;

                                        return (
                                            <div
                                                key={idx}
                                                onClick={() => { setSelectedCategoryFilter(cat.title); scrollToHomeSection('catalog-section'); }}
                                                className={`bg-creamBg rounded-2xl p-5 border transition-all duration-300 cursor-pointer group flex flex-col justify-between hover:-translate-y-1 ${selectedCategoryFilter === cat.title ? 'border-emeraldPrimary ring-2 ring-emeraldPrimary/20 shadow-lg bg-white' : 'border-slate-200 hover:border-emeraldPrimary hover:bg-white hover:shadow-xl'}`}>
                                                <div>
                                                    <div className="flex items-center justify-between mb-4">
                                                        <div className={`w-11 h-11 ${cat.bg} ${cat.text} rounded-xl flex items-center justify-center text-lg group-hover:scale-110 transition-transform`}>
                                                            <i className={`fa-solid ${cat.icon}`}></i>
                                                        </div>
                                                        <span className="text-[10px] font-extrabold bg-white border border-slate-200 text-slate-600 px-2.5 py-0.5 rounded-full">
                                                            {count} {count === 1 ? 'Title' : 'Titles'}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-extrabold text-navyDark text-base group-hover:text-emeraldPrimary transition-colors">{cat.title}</h3>
                                                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{cat.desc}</p>
                                                </div>

                                                <div className={`mt-4 pt-3 border-t border-slate-200/70 text-[11px] font-bold ${cat.text} flex items-center justify-between`}>
                                                    <span>Browse Titles</span>
                                                    <i className="fa-solid fa-arrow-right group-hover:translate-x-1 transition-transform"></i>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>

                        {/* LIVE CATALOG PUBLICATIONS & JOURNALS SECTION */}
                        <section id="catalog-section" className="py-16 bg-creamBg border-b border-slate-200">
                            <div className="w-full px-4 sm:px-8 lg:px-12 space-y-12">

                                {/* Catalog Header & Filter Pills */}
                                <div className="space-y-6">
                                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                                        <div>
                                            <span className="text-xs font-bold uppercase tracking-wider text-emeraldPrimary">Verified Digital Editions</span>
                                            <h2 className="text-3xl font-extrabold text-navyDark mt-1 flex items-center gap-2">
                                                Catalog Publications
                                                {selectedCategoryFilter !== 'All' && (
                                                    <span className="text-xs bg-emeraldPrimary text-white px-3 py-1 rounded-full font-bold">
                                                        {selectedCategoryFilter}
                                                    </span>
                                                )}
                                            </h2>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedCategoryFilter('All')}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${selectedCategoryFilter === 'All' ? 'bg-navyDark text-white' : 'bg-white border border-slate-200 text-slate-700 hover:border-emeraldPrimary'}`}>
                                                All ({storeBooks.length})
                                            </button>
                                            {categoriesList.map(c => (
                                                <button
                                                    key={c.id}
                                                    type="button"
                                                    onClick={() => setSelectedCategoryFilter(c.categoryName)}
                                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${selectedCategoryFilter === c.categoryName ? 'bg-emeraldPrimary text-white' : 'bg-white border border-slate-200 text-slate-700 hover:border-emeraldPrimary'}`}>
                                                    {c.categoryName}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {[
                                                { id: 'all', label: 'All Fields' },
                                                { id: 'title', label: 'Book Name' },
                                                { id: 'isbn', label: 'ISBN No.' },
                                                { id: 'category', label: 'Category' }
                                            ].map(m => (
                                                <button
                                                    key={m.id}
                                                    type="button"
                                                    onClick={() => setSearchFieldMode(m.id)}
                                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${searchFieldMode === m.id
                                                        ? 'bg-navyDark text-white'
                                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                                                    {m.label}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="flex items-center gap-2 flex-1 md:max-w-md bg-slate-50 border border-slate-200 focus-within:border-emeraldPrimary focus-within:bg-white rounded-xl px-3 py-1.5">
                                            <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs"></i>
                                            <input
                                                type="text"
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                placeholder={
                                                    searchFieldMode === 'isbn'
                                                        ? 'Enter ISBN number...'
                                                        : searchFieldMode === 'category'
                                                            ? 'Enter category name...'
                                                            : searchFieldMode === 'title'
                                                                ? 'Enter book name or author...'
                                                                : 'Search book name, ISBN, or category...'
                                                }
                                                className="w-full bg-transparent text-xs text-slate-800 outline-none py-1"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleToggleVoiceSearch}
                                                title={isListeningVoice ? 'Stop Voice Search' : 'Voice Search'}
                                                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs cursor-pointer transition ${isListeningVoice
                                                    ? 'bg-rose-600 text-white animate-pulse'
                                                    : 'bg-emeraldLight text-emeraldPrimary hover:bg-emeraldPrimary hover:text-white'}`}>
                                                <i className={`fa-solid ${isListeningVoice ? 'fa-microphone-lines' : 'fa-microphone'}`}></i>
                                            </button>
                                        </div>
                                    </div>

                                    {loadingBooks ? (
                                        <div className="py-16 text-center text-xs font-bold text-slate-500 flex flex-col items-center gap-2">
                                            <i className="fa-solid fa-spinner fa-spin text-2xl text-emeraldPrimary"></i>
                                            <span>Loading Publications from BJainRx Library...</span>
                                        </div>
                                    ) : filteredStoreBooks.length === 0 ? (
                                        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
                                            <p className="text-sm font-bold text-navyDark">No publications found matching your filter.</p>
                                            <button
                                                type="button"
                                                onClick={() => { setSelectedCategoryFilter('All'); setSearchQuery(''); }}
                                                className="text-xs font-bold text-emeraldPrimary hover:underline cursor-pointer">
                                                Reset Filters
                                            </button>
                                        </div>
                                    ) : (
                                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-6">
                                                    {filteredStoreBooks.map(b => {
                                                        const coverSrc = b.image || b.Image || '/images/default-cover.png';
                                                        const bookTitle = b.itemName || b.ItemName || 'Untitled Edition';
                                                        const bookPrice = b.price !== undefined ? b.price : (b.Price ?? 0);
                                                        const pageCount = b.noOfPages || b.NoOfPages;
                                                        const bookLang = b.language || b.Language || 'English';

                                                        return (
                                                            <div
                                                                key={b.id || b.Id}
                                                                className="card-3d-hover bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:border-emeraldPrimary/50 flex flex-col justify-between group">

                                                                {/* TOP COVER CONTAINER (NO CROPPING + PORTRAIT ASPECT RATIO) */}
                                                                <div>
                                                                    <div
                                                                        onClick={() => handleReadAccess(b)}
                                                                        className="relative aspect-[3/4] w-full bg-gradient-to-b from-slate-100 via-slate-50 to-slate-100 p-3 sm:p-4 flex items-center justify-center overflow-hidden cursor-pointer border-b border-slate-100">

                                                                        {/* Subtle Ambient Blur Background */}
                                                                        <img
                                                                            src={coverSrc}
                                                                            alt=""
                                                                            aria-hidden="true"
                                                                            className="absolute inset-0 w-full h-full object-cover opacity-15 blur-md scale-110 pointer-events-none"
                                                                        />

                                                                        {/* Actual Full Book Cover (Never Cropped) */}
                                                                        <img
                                                                            src={coverSrc}
                                                                            alt={bookTitle}
                                                                            loading="lazy"
                                                                            onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                                                            className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-md shadow-md group-hover:scale-105 transition-transform duration-500"
                                                                        />

                                                                        {/* Top Badges */}
                                                                        <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-start justify-between gap-1.5 pointer-events-none">
                                                                            <span className="bg-navyDark/90 backdrop-blur-xs text-white text-[9px] sm:text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase tracking-wider shadow-xs truncate max-w-[70%]">
                                                                                {getBookCategoryName(b)}
                                                                            </span>

                                                                            {(b.isRoyaltyApplicable || b.IsRoyaltyApplicable) && (
                                                                                <span className="bg-goldAccent text-navyDark text-[9px] font-black px-2 py-0.5 rounded-md shadow-xs flex items-center gap-1 shrink-0">
                                                                                    <i className="fa-solid fa-crown text-[8px]"></i>
                                                                                    <span className="hidden sm:inline">Royalty</span>
                                                                                </span>
                                                                            )}
                                                                        </div>

                                                                        {/* Hover Quick-Read Overlay (Desktop) */}
                                                                        <div className="hidden sm:flex absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-navyDark/80 via-navyDark/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 justify-center">
                                                                            <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                                                                                <i className="fa-solid fa-eye text-emeraldPrimary"></i> Click to Preview / Read
                                                                            </span>
                                                                        </div>
                                                                    </div>

                                                                    {/* BOOK METADATA BODY */}
                                                                    <div className="p-3 sm:p-4 space-y-1.5">
                                                                        {/* Language & Pages Micro-Tags */}
                                                                        <div className="flex items-center flex-wrap gap-1.5 text-[10px] font-bold text-slate-500">
                                                                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                                                                                {bookLang}
                                                                            </span>
                                                                            {pageCount > 0 && (
                                                                                <span className="bg-emeraldLight/70 text-emeraldPrimary px-2 py-0.5 rounded">
                                                                                    {pageCount} Pages
                                                                                </span>
                                                                            )}
                                                                        </div>

                                                                        {/* Title */}
                                                                        <h3
                                                                            onClick={() => handleReadAccess(b)}
                                                                            className="font-extrabold text-navyDark text-xs sm:text-sm leading-snug line-clamp-2 min-h-[2.4rem] group-hover:text-emeraldPrimary transition-colors cursor-pointer"
                                                                            title={bookTitle}>
                                                                            {bookTitle}
                                                                        </h3>

                                                                        {/* Author */}
                                                                        <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                                                                            by <span className="text-slate-700 font-semibold">{getBookAuthorName(b)}</span>
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                {/* PRICE & ACTION FOOTER */}
                                                                <div className="p-3 sm:p-4 pt-0 mt-auto">
                                                                    <div className="pt-2.5 border-t border-slate-100 flex flex-col xs:flex-row sm:flex-col xl:flex-row items-stretch sm:items-stretch xl:items-center justify-between gap-2">
                                                                        <div className="flex items-baseline justify-between xl:block">
                                                                            <span className="text-[10px] text-slate-400 font-bold uppercase xl:hidden">Digital Edition</span>
                                                                            <span className="text-base sm:text-lg font-black text-navyDark tracking-tight">
                                                                                ₹{Number(bookPrice).toLocaleString('en-IN')}
                                                                            </span>
                                                                        </div>

                                                                        <div className="grid grid-cols-2 gap-1.5 w-full xl:w-auto">
                                                                            <button
                                                                                type="button"
                                                                                onClick={async () => {
                                                                                    if (!user.isLoggedIn) {
                                                                                        setPendingBookForPlan(b);
                                                                                        openAuthModal('login');
                                                                                        return;
                                                                                    }
                                                                                    const hasPlanHistory = hasEverPurchasedPlan || await checkUserPlanHistory();
                                                                                    if (!hasPlanHistory) {
                                                                                        setPendingBookForPlan(b);
                                                                                        changeNavState({ activeTab: 'user-plans' });
                                                                                        triggerToast("Please choose a Subscription Plan first!");
                                                                                        return;
                                                                                    }
                                                                                    handleOpenSingleBookCheckoutWithSuggestion(b);
                                                                                }}
                                                                                className="bg-emeraldPrimary hover:bg-emeraldHover text-white px-2.5 py-2 rounded-xl text-[11px] font-bold transition shadow-xs cursor-pointer flex items-center justify-center gap-1">
                                                                                <i className="fa-solid fa-cart-shopping text-[10px]"></i>
                                                                                <span>Buy</span>
                                                                            </button>

                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleReadAccess(b)}
                                                                                className="bg-navyDark hover:bg-navyDeep text-white px-2.5 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1">
                                                                                <i className="fa-solid fa-book-open text-emeraldPrimary text-[10px]"></i>
                                                                                <span>Read</span>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                    )}
                                </div>

                                {/* ACADEMIC & CLINICAL JOURNALS SECTION */}
                                {filteredStoreJournals.length > 0 && (
                                    <div className="space-y-6 pt-10 border-t border-slate-200">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <span className="text-xs font-bold uppercase tracking-wider text-publisherPurple">Peer-Reviewed Research</span>
                                                <h2 className="text-2xl font-extrabold text-navyDark mt-1 flex items-center gap-2">
                                                    <i className="fa-solid fa-newspaper text-publisherPurple"></i> Academic & Clinical Journals
                                                </h2>
                                            </div>
                                            <span className="bg-purple-50 text-publisherPurple border border-publisherPurple/20 text-xs font-bold px-3 py-1 rounded-full">
                                                {filteredStoreJournals.length} Published Issue(s)
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-6">
                                            {filteredStoreJournals.map(j => {
                                                const journalAsItem = {
                                                    ...j,
                                                    itemName: j.name,
                                                    authorName: j.publisherName,
                                                    image: j.coverImagePath,
                                                    itemType: 'Journal',
                                                    streamUrl: `/api/journal/view-pdf/${j.id}`
                                                };
                                                return (
                                                    <div key={j.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
                                                        <div>
                                                            <div
                                                                onClick={() => handleReadAccess(journalAsItem)}
                                                                className="aspect-[3/4] bg-slate-50 p-3 sm:p-4 relative overflow-hidden flex items-center justify-center border-b border-slate-100 cursor-pointer">
                                                                <img
                                                                    src={j.coverImagePath || '/images/default-cover.png'}
                                                                    alt={j.name}
                                                                    loading="lazy"
                                                                    onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                                                    className="max-h-full max-w-full w-auto h-auto object-contain rounded-md shadow-md group-hover:scale-105 transition-transform duration-500"
                                                                />
                                                                <span className="absolute top-3 left-3 bg-publisherPurple text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase">
                                                                    {j.frequency || 'Journal'}
                                                                </span>
                                                                {j.issn && (
                                                                    <span className="absolute bottom-2 right-2 bg-navyDark/85 text-white text-[9px] font-mono px-2 py-0.5 rounded">
                                                                        ISSN: {j.issn}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="p-5 space-y-1">
                                                                <h3 className="font-bold text-navyDark text-sm line-clamp-2" title={j.name}>{j.name}</h3>
                                                                <p className="text-xs text-slate-500">{j.publisherName}</p>
                                                                {j.volumeIssue && <p className="text-[11px] font-bold text-publisherPurple">{j.volumeIssue}</p>}
                                                            </div>
                                                        </div>

                                                        <div className="p-5 pt-0">
                                                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                                                <span className="text-lg font-black text-navyDark">₹{j.price ?? 0}</span>
                                                                <div className="flex space-x-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={async () => {
                                                                            if (!user.isLoggedIn) {
                                                                                setPendingBookForPlan(journalAsItem);
                                                                                openAuthModal('login');
                                                                                return;
                                                                            }
                                                                            const hasPlanHistory = hasEverPurchasedPlan || await checkUserPlanHistory();
                                                                            if (!hasPlanHistory) {
                                                                                setPendingBookForPlan(journalAsItem);
                                                                                changeNavState({ activeTab: 'user-plans' });
                                                                                triggerToast("Please choose a Subscription Plan first!");
                                                                                return;
                                                                            }
                                                                            handleOpenSingleBookCheckoutWithSuggestion(journalAsItem);
                                                                        }}
                                                                        className="bg-emeraldPrimary hover:bg-emeraldHover text-white px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer">
                                                                        Buy
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleReadAccess(journalAsItem)}
                                                                        className="bg-publisherPurple hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer">
                                                                        Read
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* ABOUT US SECTION (MEDICAL PUBLISHING HERITAGE & RESPONSIVE ARCHITECTURE) */}
                        <section id="about-us" className="py-16 sm:py-20 bg-white border-b border-slate-200 overflow-hidden">
                            <div className="w-full px-4 sm:px-8 lg:px-12">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">

                                    {/* LEFT CONTENT & PILLARS */}
                                    <div className="lg:col-span-7 space-y-6">
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emeraldLight text-emeraldPrimary text-xs font-extrabold uppercase tracking-wider">
                                            <i className="fa-solid fa-award"></i>
                                            <span>About B.JainRx House</span>
                                        </div>

                                        <h2 className="text-2xl sm:text-4xl font-extrabold text-navyDark leading-tight">
                                            Pioneering Homeopathic Knowledge <span className="text-emeraldPrimary">Since 1966</span>
                                        </h2>

                                        <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                                            B.JainRx is the world's largest publisher of homeopathic books, repertories, and peer-reviewed journals. Through <strong className="text-navyDark">BJainRx</strong>, we bring six decades of clinical literature into the digital era with instant search, curated bundles, and DRM-protected cloud access.
                                        </p>

                                        {/* Feature Grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                                            <div className="bg-creamBg p-4 sm:p-5 rounded-2xl border border-slate-200/80 hover:border-emeraldPrimary/50 transition flex items-start gap-3.5">
                                                <div className="w-10 h-10 rounded-xl bg-emeraldLight text-emeraldPrimary flex items-center justify-center text-base shrink-0">
                                                    <i className="fa-solid fa-shield-halved"></i>
                                                </div>
                                                <div>
                                                    <h4 className="font-extrabold text-navyDark text-sm">Genuine & Verified</h4>
                                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">Directly digitized from original manuscripts and peer-reviewed clinical editions.</p>
                                                </div>
                                            </div>

                                            <div className="bg-creamBg p-4 sm:p-5 rounded-2xl border border-slate-200/80 hover:border-emeraldPrimary/50 transition flex items-start gap-3.5">
                                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-base shrink-0">
                                                    <i className="fa-solid fa-cloud-arrow-down"></i>
                                                </div>
                                                <div>
                                                    <h4 className="font-extrabold text-navyDark text-sm">Multi-Device Cloud</h4>
                                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">Read seamlessly across Windows, macOS, Android, and iOS with live page sync.</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Heritage Stats Bar */}
                                        <div className="grid grid-cols-3 gap-3 sm:gap-6 pt-4 border-t border-slate-100">
                                            <div>
                                                <div className="text-xl sm:text-2xl font-black text-navyDark">58+ Yrs</div>
                                                <div className="text-[11px] font-semibold text-slate-500">Publishing Legacy</div>
                                            </div>
                                            <div>
                                                <div className="text-xl sm:text-2xl font-black text-emeraldPrimary">120+</div>
                                                <div className="text-[11px] font-semibold text-slate-500">Countries Served</div>
                                            </div>
                                            <div>
                                                <div className="text-xl sm:text-2xl font-black text-navyDark">100%</div>
                                                <div className="text-[11px] font-semibold text-slate-500">Authentic Editions</div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* RIGHT EDITORIAL HERITAGE CARD (NO OVERFLOW ON MOBILE) */}
                                    <div className="lg:col-span-5 flex justify-center">
                                        <div className="relative w-full max-w-md">
                                            <div className="rounded-3xl overflow-hidden shadow-2xl border border-slate-200 bg-navyDark relative">
                                                <img
                                                    src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80"
                                                    alt="B. Jain Digital Medical Library Archive"
                                                    className="w-full h-72 sm:h-80 object-cover opacity-85"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-navyDark via-navyDark/40 to-transparent"></div>
                                                <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white">
                                                    <span className="text-[10px] font-black uppercase tracking-wider bg-emeraldPrimary/90 text-white px-2.5 py-1 rounded-md">
                                                        Global Medical Archive
                                                    </span>
                                                    <p className="text-sm sm:text-base font-bold mt-2 leading-snug">
                                                        Empowering Homeopathic Colleges, Researchers & Clinicians Worldwide
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Responsive Floating Trust Pill (Safe on Mobile & Desktop) */}
                                            <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-left-5 bg-navyDark text-white p-4 rounded-2xl shadow-xl border border-emeraldPrimary/40 flex items-center gap-3.5 max-w-xs mx-auto sm:mx-0">
                                                <div className="w-11 h-11 rounded-xl bg-emeraldPrimary flex items-center justify-center font-black text-navyDark text-sm shrink-0">
                                                    58+
                                                </div>
                                                <div>
                                                    <h4 className="font-extrabold text-xs text-white">Years of Clinical Trust</h4>
                                                    <p className="text-[11px] text-slate-300">Serving 60,000+ practitioners globally</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </section>

                        {/* PLANS & SUBSCRIPTION PRICING SECTION (ENTERPRISE SAAS PRICING UI) */}
                        <section id="plans" className="py-16 sm:py-20 bg-creamBg border-b border-slate-200">
                            <div className="w-full px-4 sm:px-8 lg:px-12">
                                <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-14 space-y-3">
                                    <span className="inline-block text-xs font-extrabold uppercase tracking-wider text-emeraldPrimary bg-emeraldLight px-3.5 py-1 rounded-full">
                                        Simple & Transparent Pricing
                                    </span>
                                    <h2 className="text-2xl sm:text-4xl font-extrabold text-navyDark">
                                        Choose Your Reader Access Plan
                                    </h2>
                                    <p className="text-slate-600 text-xs sm:text-sm max-w-xl mx-auto">
                                        Unlock verified homeopathic books with a membership plan. Add special rare editions or curated bundles anytime.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch max-w-6xl mx-auto">
                                    {(plansList.length > 0 ? plansList.slice(0, 3) : [
                                        { id: 'p1', planName: 'Basic Plan', priceIncludingTax: 999, validityInDays: 365, targetUser: 'Reader', maxBookLimit: 3 },
                                        { id: 'p2', planName: 'Advance Plan', priceIncludingTax: 1999, validityInDays: 730, targetUser: 'Reader', maxBookLimit: 10 },
                                        { id: 'p3', planName: 'Premium Plan', priceIncludingTax: 2999, validityInDays: 1095, targetUser: 'Reader', maxBookLimit: -1 }
                                    ]).map((plan, idx) => {
                                        const isFeatured = idx === 1;
                                        const pName = plan.planName || plan.PlanName;
                                        const pPrice = Number(plan.priceIncludingTax ?? plan.PriceIncludingTax ?? 999);
                                        const pDays = Number(plan.validityInDays || plan.ValidityInDays || 365);
                                        const pLimit = plan.maxBookLimit ?? plan.MaxBookLimit;
                                        const approxMonths = Math.max(1, Math.round(pDays / 30));
                                        const perMonthCost = Math.round(pPrice / approxMonths);

                                        return (
                                            <div
                                                key={plan.id || idx}
                                                className={isFeatured
                                                    ? "bg-navyDark text-white rounded-3xl p-6 sm:p-8 border-2 border-emeraldPrimary shadow-2xl flex flex-col justify-between relative md:-translate-y-3 transition-transform"
                                                    : "bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs hover:shadow-xl hover:border-emeraldPrimary/40 transition-all flex flex-col justify-between"}>
                                                {isFeatured && (
                                                    <span className="absolute -top-3.5 right-6 bg-gradient-to-r from-emeraldPrimary to-teal-400 text-white font-black text-[10px] uppercase tracking-wider px-3.5 py-1 rounded-full shadow-md">
                                                        Most Popular Choice
                                                    </span>
                                                )}

                                                <div>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isFeatured ? 'text-emeraldPrimary' : 'text-slate-500'}`}>
                                                            {plan.targetUser || plan.TargetUser || 'Reader Pass'}
                                                        </span>
                                                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${isFeatured ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-600'}`}>
                                                            ~₹{perMonthCost}/mo
                                                        </span>
                                                    </div>

                                                    <h3 className={`text-xl sm:text-2xl font-extrabold mt-2 ${isFeatured ? 'text-white' : 'text-navyDark'}`}>
                                                        {pName}
                                                    </h3>
                                                    <p className={`text-xs mt-1.5 ${isFeatured ? 'text-slate-300' : 'text-slate-500'}`}>
                                                        Valid for {pDays} Days ({approxMonths} Months) • Full DRM Access
                                                    </p>

                                                    <div className={`my-6 pb-6 border-b ${isFeatured ? 'border-white/10' : 'border-slate-100'}`}>
                                                        <span className={`text-3xl sm:text-4xl font-black tracking-tight ${isFeatured ? 'text-white' : 'text-navyDark'}`}>
                                                            ₹{pPrice.toLocaleString('en-IN')}
                                                        </span>
                                                        <span className={`text-xs font-medium ml-1 ${isFeatured ? 'text-slate-400' : 'text-slate-500'}`}>
                                                            / {pDays} days (incl. tax)
                                                        </span>
                                                    </div>

                                                    <ul className={`space-y-3 text-xs mb-8 ${isFeatured ? 'text-slate-200' : 'text-slate-600'}`}>
                                                        <li className="flex items-start gap-2.5">
                                                            <i className="fa-solid fa-circle-check text-emeraldPrimary mt-0.5"></i>
                                                            <span><strong>{pLimit === -1 ? 'Unlimited' : `${pLimit || 3}+`} Books</strong> Included Access</span>
                                                        </li>
                                                        <li className="flex items-start gap-2.5">
                                                            <i className="fa-solid fa-circle-check text-emeraldPrimary mt-0.5"></i>
                                                            <span>DRM Protected Continuous PDF Reader</span>
                                                        </li>
                                                        <li className="flex items-start gap-2.5">
                                                            <i className="fa-solid fa-circle-check text-emeraldPrimary mt-0.5"></i>
                                                            <span>Automatic Page Progress & Library Sync</span>
                                                        </li>
                                                        <li className="flex items-start gap-2.5">
                                                            <i className="fa-solid fa-circle-check text-emeraldPrimary mt-0.5"></i>
                                                            <span>Eligible for Curated Book Bundles</span>
                                                        </li>
                                                    </ul>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!user.isLoggedIn) {
                                                            openAuthModal('login');
                                                        } else {
                                                            changeNavState({ activeTab: 'user-plans' });
                                                        }
                                                    }}
                                                    className={isFeatured
                                                        ? "w-full bg-emeraldPrimary hover:bg-emeraldHover text-white font-bold py-3.5 rounded-xl text-xs transition shadow-lg shadow-emeraldPrimary/30 cursor-pointer flex items-center justify-center gap-2"
                                                        : "w-full bg-navyDark hover:bg-navyDeep text-white font-bold py-3.5 rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-2"}>
                                                    <span>Select {pName}</span>
                                                    <i className="fa-solid fa-arrow-right text-[10px]"></i>
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>

                        {/* SERVICES & PUBLISHER SECTION */}
                        <section id="services" className="py-16 sm:py-20 bg-white border-b border-slate-200">
                            <div className="w-full px-4 sm:px-8 lg:px-12">
                                <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
                                    <span className="text-xs font-extrabold uppercase tracking-wider text-emeraldPrimary">Our Core Services</span>
                                    <h2 className="text-2xl sm:text-4xl font-extrabold text-navyDark">Services for Readers & Authors</h2>
                                    <p className="text-slate-600 text-xs sm:text-sm">Whether you are a practicing physician, student, or book author, BJainRx provides end-to-end digital distribution and security.</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                                    <div className="bg-creamBg p-6 sm:p-7 rounded-2xl border border-slate-200/90 hover:border-emeraldPrimary/50 hover:shadow-lg transition-all space-y-3.5">
                                        <div className="w-12 h-12 bg-emeraldLight text-emeraldPrimary rounded-xl flex items-center justify-center text-xl">
                                            <i className="fa-solid fa-laptop-medical"></i>
                                        </div>
                                        <h3 className="font-extrabold text-navyDark text-base sm:text-lg">Digital Reader Ecosystem</h3>
                                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">High-speed e-book rendering engine with zoom controls, continuous scroll, and automatic page progress tracking.</p>
                                    </div>

                                    <div className="bg-creamBg p-6 sm:p-7 rounded-2xl border border-slate-200/90 hover:border-publisherPurple/40 hover:shadow-lg transition-all space-y-3.5">
                                        <div className="w-12 h-12 bg-purple-50 text-publisherPurple rounded-xl flex items-center justify-center text-xl">
                                            <i className="fa-solid fa-feather-pointed"></i>
                                        </div>
                                        <h3 className="font-extrabold text-navyDark text-base sm:text-lg">Publisher & Author Portal</h3>
                                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">Publish your original homeopathic research, clinical case studies, or new translations to a worldwide audience of 60,000+ doctors.</p>
                                    </div>

                                    <div className="bg-creamBg p-6 sm:p-7 rounded-2xl border border-slate-200/90 hover:border-amber-400/60 hover:shadow-lg transition-all space-y-3.5">
                                        <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center text-xl">
                                            <i className="fa-solid fa-shield-halved"></i>
                                        </div>
                                        <h3 className="font-extrabold text-navyDark text-base sm:text-lg">Copyright & Anti-Piracy DRM</h3>
                                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">Protected license signatures and dynamic visible watermarks prevent illegal copying, ensuring author copyrights remain protected.</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* CONTACT US SECTION */}
                        <section id="contact" className="py-16 sm:py-20 bg-creamBg">
                            <div className="w-full px-4 sm:px-8 lg:px-12">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">

                                    {/* LEFT SUPPORT INFO CARDS */}
                                    <div className="lg:col-span-5 space-y-6">
                                        <div>
                                            <span className="text-xs font-extrabold uppercase tracking-wider text-emeraldPrimary">Get in Touch</span>
                                            <h2 className="text-2xl sm:text-3xl font-extrabold text-navyDark mt-1">Contact Customer & Reader Support</h2>
                                            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mt-2">
                                                Have questions about your subscription plan, book licenses, or submitting a manuscript for publication? Our team is available to assist you.
                                            </p>
                                        </div>

                                        <div className="space-y-3 text-xs">
                                            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-start gap-3.5 shadow-2xs">
                                                <div className="w-10 h-10 bg-emeraldLight text-emeraldPrimary rounded-xl flex items-center justify-center text-sm shrink-0">
                                                    <i className="fa-solid fa-location-dot"></i>
                                                </div>
                                                <div>
                                                    <span className="font-extrabold text-navyDark block">Headquarters</span>
                                                    <span className="text-slate-600 mt-0.5 block">B. Jain Publishers (P) Ltd., D-157, Sector 63, Noida, U.P., India</span>
                                                </div>
                                            </div>

                                            <a href="mailto:support@bjainrx.com" className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-emeraldPrimary transition flex items-start gap-3.5 shadow-2xs block">
                                                <div className="w-10 h-10 bg-emeraldLight text-emeraldPrimary rounded-xl flex items-center justify-center text-sm shrink-0">
                                                    <i className="fa-solid fa-envelope"></i>
                                                </div>
                                                <div>
                                                    <span className="font-extrabold text-navyDark block">Email Support</span>
                                                    <span className="text-slate-600 mt-0.5 block">support@bjainrx.com | publisher@bjainrx.com</span>
                                                </div>
                                            </a>

                                            <a href="tel:+911204933333" className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-emeraldPrimary transition flex items-start gap-3.5 shadow-2xs block">
                                                <div className="w-10 h-10 bg-emeraldLight text-emeraldPrimary rounded-xl flex items-center justify-center text-sm shrink-0">
                                                    <i className="fa-solid fa-phone"></i>
                                                </div>
                                                <div>
                                                    <span className="font-extrabold text-navyDark block">Direct Helpline</span>
                                                    <span className="text-slate-600 mt-0.5 block">+91 120 493 3333 | Toll Free: 1800 11 1414</span>
                                                </div>
                                            </a>
                                        </div>
                                    </div>

                                    {/* RIGHT CONTACT FORM */}
                                    <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
                                        <form
                                            onSubmit={async (e) => {
                                                e.preventDefault();
                                                if (!contactForm.senderName.trim() || !contactForm.emailAddress.trim() || !contactForm.messageText.trim()) {
                                                    triggerToast('Please fill all required fields.', 'error');
                                                    return;
                                                }
                                                setSendingContact(true);
                                                try {
                                                    const res = await fetch('/api/contactmessages', {
                                                        method: 'POST',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify(contactForm)
                                                    });
                                                    const data = await window.safeJsonParse(res);
                                                    if (res.ok) {
                                                        triggerToast(data.message || 'Message sent! Our support team will respond shortly.');
                                                        setContactForm({
                                                            senderName: '',
                                                            emailAddress: '',
                                                            inquiryCategory: 'Reader Subscription Assistance',
                                                            messageText: ''
                                                        });
                                                        if (isAdmin) fetchContactMessages();
                                                    } else {
                                                        triggerToast(data.message || 'Failed to send message.', 'error');
                                                    }
                                                } catch (err) {
                                                    triggerToast('Network error: ' + err.message, 'error');
                                                } finally {
                                                    setSendingContact(false);
                                                }
                                            }}
                                            className="space-y-4">
                                            <div className="border-b border-slate-100 pb-3">
                                                <h3 className="font-extrabold text-navyDark text-base sm:text-lg">Send us a Direct Message</h3>
                                                <p className="text-xs text-slate-500 mt-0.5">Our support team typically responds within 24 working hours.</p>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1">Your Name *</label>
                                                    <input
                                                        type="text"
                                                        required
                                                        placeholder="Dr. Sharma"
                                                        value={contactForm.senderName}
                                                        onChange={e => setContactForm({ ...contactForm, senderName: e.target.value })}
                                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                                                    <input
                                                        type="email"
                                                        required
                                                        placeholder="doctor@clinic.com"
                                                        value={contactForm.emailAddress}
                                                        onChange={e => setContactForm({ ...contactForm, emailAddress: e.target.value })}
                                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 mb-1">Inquiry Category</label>
                                                <select
                                                    value={contactForm.inquiryCategory}
                                                    onChange={e => setContactForm({ ...contactForm, inquiryCategory: e.target.value })}
                                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition">
                                                    <option value="Reader Subscription Assistance">Reader Subscription Assistance</option>
                                                    <option value="Publisher / Author Inquiry">Publisher / Author Inquiry</option>
                                                    <option value="Institutional & College Access">Institutional & College Access</option>
                                                    <option value="General Support">General Support</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-slate-700 mb-1">Your Message *</label>
                                                <textarea
                                                    rows="4"
                                                    required
                                                    placeholder="Describe how we can help you..."
                                                    value={contactForm.messageText}
                                                    onChange={e => setContactForm({ ...contactForm, messageText: e.target.value })}
                                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emeraldPrimary transition"></textarea>
                                            </div>

                                            <button
                                                type="submit"
                                                disabled={sendingContact}
                                                className="w-full bg-emeraldPrimary hover:bg-emeraldHover text-white font-bold py-3.5 rounded-xl text-xs sm:text-sm transition shadow-md shadow-emeraldPrimary/20 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                                                <i className="fa-solid fa-paper-plane"></i>
                                                <span>{sendingContact ? 'Sending Message...' : 'Send Message'}</span>
                                            </button>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </main>
                )}
            </div>

                        {/* FOOTER */}
                        <footer className="bg-navyDark text-slate-300 py-12 border-t border-white/10">
                            <div className="w-full px-4 sm:px-8 lg:px-12">
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800 text-xs">
                                    <div className="space-y-3">
                                        <div className="flex items-center space-x-2">
                                            <span className="text-2xl font-extrabold text-white">B.Jain</span>
                                            <span className="text-2xl font-black text-emeraldPrimary">Rx</span>
                                        </div>
                                        <p className="text-slate-400 leading-relaxed">
                                            The world's most trusted homeopathic publishing platform, serving digital e-books globally since 1966.
                                        </p>
                                        <p className="text-emeraldPrimary font-bold">www.bjainrx.com</p>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-xs">Navigation</h4>
                                        <ul className="space-y-2 text-slate-400">
                                            <li><button type="button" onClick={() => scrollToHomeSection('about-us')} className="hover:text-emeraldPrimary cursor-pointer">About Us</button></li>
                                            <li><button type="button" onClick={() => scrollToHomeSection('plans')} className="hover:text-emeraldPrimary cursor-pointer">Subscriptions</button></li>
                                            <li><button type="button" onClick={() => scrollToHomeSection('services')} className="hover:text-emeraldPrimary cursor-pointer">Publisher Services</button></li>
                                            <li><button type="button" onClick={() => scrollToHomeSection('contact')} className="hover:text-emeraldPrimary cursor-pointer">Contact Us</button></li>
                                        </ul>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-xs">Book Categories</h4>
                                        <ul className="space-y-2 text-slate-400">
                                            <li><button type="button" onClick={() => { setSelectedCategoryFilter('Materia Medica'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Materia Medica</button></li>
                                            <li><button type="button" onClick={() => { setSelectedCategoryFilter('Repertory'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Repertory Books</button></li>
                                            <li><button type="button" onClick={() => { setSelectedCategoryFilter('Organon'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Organon of Medicine</button></li>
                                            <li><button type="button" onClick={() => { setSelectedCategoryFilter('Clinical'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Clinical Therapeutics</button></li>
                                        </ul>
                                    </div>

                                    <div>
                                        <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-xs">Account Portals</h4>
                                        <div className="space-y-2">
                                            <button
                                                type="button"
                                                onClick={() => openAuthModal('login')}
                                                className="w-full bg-emeraldPrimary/20 text-emeraldPrimary hover:bg-emeraldPrimary hover:text-white font-bold py-2 rounded-xl text-xs transition border border-emeraldPrimary/30 cursor-pointer">
                                                Reader Sign In
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => { setSelectedRoleInput('Author'); openAuthModal('register'); }}
                                                className="w-full bg-publisherPurple/20 text-indigo-300 hover:bg-publisherPurple hover:text-white font-bold py-2 rounded-xl text-xs transition border border-publisherPurple/30 cursor-pointer">
                                                Publisher / Author Portal
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500">
                                    <p>&copy; 2026 B. Jain Publishers Pvt. Ltd. & BJainRx (www.bjainrx.com). All rights reserved.</p>
                                    <div className="flex space-x-4 mt-4 sm:mt-0">
                                        <a href="#contact" className="hover:text-emeraldPrimary"><i className="fa-brands fa-facebook text-base"></i></a>
                                        <a href="#contact" className="hover:text-emeraldPrimary"><i className="fa-brands fa-twitter text-base"></i></a>
                                        <a href="#contact" className="hover:text-emeraldPrimary"><i className="fa-brands fa-linkedin text-base"></i></a>
                                    </div>
                                </div>
                            </div>
                        </footer>
                   
                )
                

            {/* INTEGRATED SECURE CANVASES DRM PDF VIEWER MODAL */}
            {selectedBookForDrm && (
                <SecurePdfViewerModal
                    book={selectedBookForDrm}
                    user={user}
                    onClose={handleClosePdfModal}
                />
            )}

            {/* QUICK ADD CATEGORY MODAL */}
            {showAddCategoryModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-amber-500">
                        <button onClick={() => setShowAddCategoryModal(false)} className="absolute top-3 right-3 text-gray-400 hover:text-slate-800 cursor-pointer">
                            <i className="fa-solid fa-xmark text-lg"></i>
                        </button>
                        <h3 className="text-base font-bold text-[#0d233a] flex items-center gap-2">
                            <i className="fa-solid fa-layer-group text-amber-500"></i> Quick Add Category
                        </h3>
                        <form onSubmit={handleSaveQuickCategory} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Category Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={quickCategoryName}
                                    onChange={e => setQuickCategoryName(e.target.value)}
                                    placeholder="e.g. Homoeopathy"
                                    className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-amber-500"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowAddCategoryModal(false)} className="px-4 py-2 bg-gray-200 text-slate-700 font-bold rounded cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-amber-500 text-white font-bold rounded shadow cursor-pointer hover:bg-amber-600">Save Category</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* QUICK ADD LANGUAGE MODAL */}
            {showAddLanguageModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-indigo-600">
                        <button onClick={() => setShowAddLanguageModal(false)} className="absolute top-3 right-3 text-gray-400 hover:text-slate-800 cursor-pointer">
                            <i className="fa-solid fa-xmark text-lg"></i>
                        </button>
                        <h3 className="text-base font-bold text-[#0d233a] flex items-center gap-2">
                            <i className="fa-solid fa-language text-indigo-600"></i> Quick Add Language
                        </h3>
                        <form onSubmit={handleSaveQuickLanguage} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Language Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={quickLanguageName}
                                    onChange={e => setQuickLanguageName(e.target.value)}
                                    placeholder="e.g. German"
                                    className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-indigo-600"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowAddLanguageModal(false)} className="px-4 py-2 bg-gray-200 text-slate-700 font-bold rounded cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded shadow cursor-pointer hover:bg-indigo-700">Save Language</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* QUICK ADD AUTHOR MODAL */}
            {showAddAuthorModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-blue-600">
                        <button onClick={() => setShowAddAuthorModal(false)} className="absolute top-3 right-3 text-gray-400 hover:text-slate-800 cursor-pointer">
                            <i className="fa-solid fa-xmark text-lg"></i>
                        </button>
                        <h3 className="text-base font-bold text-[#0d233a] flex items-center gap-2">
                            <i className="fa-solid fa-user-pen text-blue-600"></i> Quick Add Author
                        </h3>
                        <form onSubmit={handleSaveQuickAuthor} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Author Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={quickAuthorName}
                                    onChange={e => setQuickAuthorName(e.target.value)}
                                    placeholder="e.g. Dr. William Boericke"
                                    className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-blue-600"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowAddAuthorModal(false)} className="px-4 py-2 bg-gray-200 text-slate-700 font-bold rounded cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded shadow cursor-pointer hover:bg-blue-700">Save Author</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* INTERACTIVE EXCEL GRID BULK UPLOAD MODAL */}
            {showBulkUploadModal && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[95] flex items-center justify-center p-2 md:p-6 select-none">
                    <div className="bg-white rounded-xl w-full max-w-7xl max-h-[92vh] flex flex-col shadow-2xl relative border-t-8 border-emerald-600 overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
                            <div className="flex items-center gap-3">
                                <i className="fa-solid fa-table-cells text-emerald-400 text-2xl"></i>
                                <div>
                                    <h3 className="text-base font-bold text-white">Excel-Style Interactive Bulk Upload Sheet</h3>
                                    <p className="text-[11px] text-slate-400">Directly fill multiple books in the table grid & click upload all.</p>
                                </div>
                            </div>
                            <button onClick={() => setShowBulkUploadModal(false)} className="text-slate-400 hover:text-white cursor-pointer text-xl">
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto p-4 bg-slate-50">
                            <BulkGridFormContainer
                                categoriesList={categoriesList}
                                languagesList={languagesList}
                                authorsList={authorsList}
                                vendorsList={vendorsList}
                                onSuccess={async (msg) => {
                                    triggerToast(msg);
                                    setShowBulkUploadModal(false);
                                    await fetchAuthorBooks();
                                    await fetchStoreBooks();
                                }}
                                onCancel={() => setShowBulkUploadModal(false)}
                            />
                        </div>
                    </div>
                </div>
            )}

            

            {deleteConfirmModal.show && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-red-600">
                        <div className="flex items-center gap-3 text-red-600 border-b pb-3">
                            <i className="fa-solid fa-triangle-exclamation text-2xl"></i>
                            <h3 className="font-bold text-[#0d233a] text-base">Confirm Deletion</h3>
                        </div>
                        <p className="text-xs text-slate-600">
                            Are you sure you want to delete <strong className="text-[#0d233a]">"{deleteConfirmModal.title}"</strong>? This action cannot be undone.
                        </p>
                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                onClick={() => setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' })}
                                className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200 text-slate-700 font-bold text-xs cursor-pointer">
                                Cancel
                            </button>
                            <button
                                onClick={confirmDeleteSelectedMaster}
                                className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow cursor-pointer">
                                Delete Record
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* FULL-SCREEN BOOK DETAILS, ACCESS TIMING & BUNDLE PREVIEW PAGE */}
            {singleBookCheckoutModal && (
                <div className="fixed inset-0 w-screen h-screen bg-slate-100 z-[90] flex flex-col overflow-hidden">
                    <div className="bg-[#0d233a] text-white px-6 md:px-10 py-4 flex items-center justify-between shrink-0 border-b border-slate-700 shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                                <i className="fa-solid fa-book-open text-base"></i>
                            </div>
                            <div>
                                <h2 className="font-black text-sm md:text-lg uppercase tracking-wide leading-none">
                                    Book Details & Access Timing
                                </h2>
                                <span className="text-[11px] text-slate-300">
                                    Review book details, access duration, and bundle availability before confirming
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setSingleBookCheckoutModal(null);
                                setSingleBookPreviewData(null);
                                setSuggestedBundlesForBook([]);
                                setExpandedBundleId(null);
                            }}
                            className="bg-[#be1e2d] hover:bg-red-700 text-white px-5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow">
                            <i className="fa-solid fa-arrow-left"></i> Back to Store
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 md:p-8">
                        <div className="w-full space-y-6 pb-8">
                            {isLoadingBookPreview ? (
                                <div className="py-20 text-center text-sm font-bold text-slate-600 flex flex-col items-center gap-3">
                                    <i className="fa-solid fa-spinner fa-spin text-3xl text-emerald-600"></i>
                                    <span>Loading complete book details...</span>
                                </div>
                            ) : (
                                <>
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-7 shadow-sm flex flex-col md:flex-row gap-6 items-start">
                                        <img
                                            src={singleBookPreviewData?.coverImage || singleBookCheckoutModal.image || singleBookCheckoutModal.Image || '/images/default-cover.png'}
                                            alt={singleBookCheckoutModal.itemName}
                                            className="w-40 md:w-48 h-60 md:h-64 object-cover rounded-xl border border-slate-200 shadow-md shrink-0 mx-auto md:mx-0"
                                        />

                                        <div className="flex-1 space-y-3.5 w-full">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-[11px] font-black uppercase bg-amber-100 text-amber-900 px-3 py-1 rounded-md">
                                                    {singleBookPreviewData?.categoryCode || singleBookCheckoutModal.categoryCode || 'HOMEO'}
                                                </span>
                                                {(singleBookPreviewData?.isbn || singleBookCheckoutModal.isbn) && (
                                                    <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-md border">
                                                        ISBN: {singleBookPreviewData?.isbn || singleBookCheckoutModal.isbn}
                                                    </span>
                                                )}
                                                <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-md border">
                                                    Code: {singleBookPreviewData?.itemNo || singleBookCheckoutModal.itemNo || 'N/A'}
                                                </span>
                                            </div>

                                            <h3 className="text-2xl md:text-3xl font-black text-[#0d233a] leading-snug">
                                                {singleBookPreviewData?.itemName || singleBookCheckoutModal.itemName}
                                            </h3>

                                            <p className="text-sm font-bold text-slate-600">
                                                Author: <span className="text-slate-900">{singleBookPreviewData?.authorName || getBookAuthorName(singleBookCheckoutModal)}</span>
                                            </p>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 text-xs">
                                                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Language</span>
                                                    <span className="font-black text-slate-800 text-sm">
                                                        {singleBookPreviewData?.language || singleBookCheckoutModal.language || 'English'}
                                                    </span>
                                                </div>
                                                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Pages</span>
                                                    <span className="font-black text-slate-800 text-sm">
                                                        {singleBookPreviewData?.noOfPages || singleBookCheckoutModal.noOfPages || 100} Pages
                                                    </span>
                                                </div>
                                                <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                                                    <span className="text-[10px] text-emerald-700 font-bold uppercase block">Single Book Price</span>
                                                    <span className="font-black text-emerald-700 text-xl">
                                                        ₹{singleBookPreviewData?.price ?? singleBookCheckoutModal.price ?? singleBookCheckoutModal.Price}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3.5">
                                            <div>
                                                <h4 className="text-sm font-black uppercase text-[#0d233a] flex items-center gap-2">
                                                    <i className="fa-solid fa-calendar-check text-emerald-600"></i>
                                                    Book Access Timing (Start to End Date)
                                                </h4>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    Select the Time Period:
                                                </p>
                                            </div>

                                            <select
                                                value={selectedAccessDays}
                                                onChange={(e) => setSelectedAccessDays(Number(e.target.value))}
                                                className="border-2 border-[#0d233a] rounded-xl px-4 py-2.5 text-xs font-black text-[#0d233a] bg-slate-50 outline-none cursor-pointer">
                                                <option value={30}>30 Days (1 Month Access)</option>
                                                <option value={90}>90 Days (3 Months Access)</option>
                                                <option value={180}>180 Days (6 Months Access)</option>
                                                <option value={365}>365 Days (1 Year Access)</option>
                                                <option value={3650}>Lifetime Access (10 Years)</option>
                                            </select>
                                        </div>

                                        {(() => {
                                            const startDate = new Date();
                                            const endDate = new Date();
                                            endDate.setDate(startDate.getDate() + selectedAccessDays);

                                            const startFormatted = startDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                                            const endFormatted = endDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

                                            return (
                                                <div className="bg-gradient-to-r from-[#0d233a] to-[#17395c] text-white rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                                                    <div className="text-center sm:text-left">
                                                        <span className="text-[10px] text-slate-300 uppercase font-bold block">Available From (Start Date)</span>
                                                        <span className="text-lg font-black text-emerald-400">{startFormatted}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2 text-amber-300 font-black text-xs bg-slate-900/60 px-4 py-2 rounded-full border border-slate-700">
                                                        <i className="fa-solid fa-clock"></i>
                                                        <span>{selectedAccessDays === 3650 ? 'Lifetime Validity' : `${selectedAccessDays} Days Validity`}</span>
                                                    </div>

                                                    <div className="text-center sm:text-right">
                                                        <span className="text-[10px] text-slate-300 uppercase font-bold block">Available Till (Expiry Date)</span>
                                                        <span className="text-lg font-black text-amber-300">{endFormatted}</span>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {suggestedBundlesForBook.length > 0 && (
                                        <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-5 md:p-6 space-y-3.5 shadow-sm">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-black text-indigo-950 flex items-center gap-2">
                                                    <i className="fa-solid fa-layer-group text-indigo-600"></i>
                                                    This Book Available In Bundle ({suggestedBundlesForBook.length} Bundle):
                                                </span>
                                            </div>

                                            <div className="space-y-3">
                                                {suggestedBundlesForBook.map((bnd) => {
                                                    const isExpanded = expandedBundleId === bnd.bundleId;
                                                    return (
                                                        <div key={bnd.bundleId} className="bg-white border border-indigo-200 rounded-xl overflow-hidden shadow-sm">
                                                            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                                <div>
                                                                    <div className="font-black text-sm text-slate-900 flex items-center gap-2">
                                                                        <span>{bnd.bundleName}</span>
                                                                        <span className="text-[11px] font-bold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full">
                                                                            {bnd.totalBooksCount} Books Included
                                                                        </span>
                                                                    </div>
                                                                    {bnd.description && (
                                                                        <p className="text-xs text-slate-500 mt-0.5">{bnd.description}</p>
                                                                    )}
                                                                    <div className="text-xs font-bold text-slate-600 mt-1">
                                                                        Bundle Offer Price: <span className="text-indigo-700 font-black text-sm">₹{bnd.bundlePrice}</span>
                                                                        {bnd.totalPrice > bnd.bundlePrice && (
                                                                            <span className="line-through text-slate-400 ms-2">₹{bnd.totalPrice}</span>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setExpandedBundleId(isExpanded ? null : bnd.bundleId)}
                                                                        className="bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-bold px-3.5 py-2.5 rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5 border border-indigo-300">
                                                                        <i className={`fa-solid ${isExpanded ? 'fa-chevron-up' : 'fa-eye'}`}></i>
                                                                        {isExpanded ? 'Hide Books' : `View Books (${bnd.totalBooksCount})`}
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        disabled={purchasingBundleId === bnd.bundleId}
                                                                        onClick={() => {
                                                                            if (typeof openBundleSubscriptionCheckout === 'function') {
                                                                                openBundleSubscriptionCheckout(bnd);
                                                                            } else if (typeof startBundleCheckoutFlow === 'function') {
                                                                                startBundleCheckoutFlow(bnd);
                                                                            } else {
                                                                                const bId = bnd.bundleId || bnd.id || bnd.Id;
                                                                                const bName = bnd.bundleName || bnd.BundleName || 'Book Bundle';
                                                                                const bPrice = Number(bnd.bundlePrice ?? bnd.finalPrice ?? bnd.FinalPrice ?? bnd.price ?? 0);
                                                                                const currentBookId = singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id || null;
                                                                                const days = Number(selectedAccessDays || 365);

                                                                                const checkoutItem = {
                                                                                    id: bId,
                                                                                    planName: `Bundle: ${bName}`,
                                                                                    price: bPrice,
                                                                                    validityInDays: days,
                                                                                    billingPeriod: `${days} Days Access`,
                                                                                    raw: { ...bnd, bundleId: bId, currentBookId, validityDays: days }
                                                                                };

                                                                                if (typeof setCheckoutContext === 'function') {
                                                                                    setCheckoutContext({ type: 'bundle', validityDays: days, item: checkoutItem });
                                                                                }
                                                                                if (typeof setSelectedCheckoutPlan === 'function') {
                                                                                    setSelectedCheckoutPlan(checkoutItem);
                                                                                }
                                                                                if (typeof setSingleBookCheckoutModal === 'function') {
                                                                                    setSingleBookCheckoutModal(null);
                                                                                }
                                                                                if (typeof changeNavState === 'function') {
                                                                                    changeNavState({ activeTab: 'subscription-checkout' });
                                                                                }
                                                                                if (typeof setActiveTab === 'function') {
                                                                                    setActiveTab('subscription-checkout');
                                                                                }
                                                                            }
                                                                        }}
                                                                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-4 py-2.5 rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow">
                                                                        <i className="fa-solid fa-cart-shopping"></i>
                                                                        {purchasingBundleId === bnd.bundleId
                                                                            ? 'Unlocking Bundle...'
                                                                            : `Buy Bundle @ ₹${bnd.bundlePrice}`}
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {isExpanded && (
                                                                <div className="bg-slate-50 border-t border-indigo-100 p-4 space-y-2.5">
                                                                    <div className="text-[11px] font-black uppercase text-indigo-900 tracking-wider">
                                                                        Books Included in "{bnd.bundleName}":
                                                                    </div>
                                                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                                                        {(bnd.booksInBundle || []).map((bItem) => (
                                                                            <div
                                                                                key={bItem.bookId}
                                                                                className={`p-3 rounded-xl border flex items-center gap-3 bg-white ${bItem.isCurrentBook ? 'border-emerald-400 ring-1 ring-emerald-300' : 'border-slate-200'}`}>
                                                                                <img
                                                                                    src={bItem.coverImage || '/images/default-cover.png'}
                                                                                    alt={bItem.itemName}
                                                                                    className="w-12 h-16 object-cover rounded border shrink-0"
                                                                                />
                                                                                <div className="min-w-0 flex-1">
                                                                                    {bItem.isCurrentBook && (
                                                                                        <span className="text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded inline-block mb-0.5">
                                                                                            Selected Book
                                                                                        </span>
                                                                                    )}
                                                                                    <div className="font-black text-xs text-slate-900 truncate" title={bItem.itemName}>
                                                                                        {bItem.itemName}
                                                                                    </div>
                                                                                    <div className="text-[10px] text-slate-500 truncate">
                                                                                        by {bItem.authorName}
                                                                                    </div>
                                                                                    <div className="text-[11px] font-extrabold text-slate-700 mt-0.5">
                                                                                        Individual Price: ₹{bItem.price}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                                        <div className="text-sm text-slate-600">
                                            Single Book Payable Amount:{' '}
                                            <strong className="text-2xl font-black text-emerald-700">
                                                ₹{singleBookPreviewData?.price ?? singleBookCheckoutModal.price ?? singleBookCheckoutModal.Price}
                                            </strong>
                                        </div>

                                            <button
                                                type="button"
                                                disabled={isPurchasingSingleBook}
                                                onClick={() => {
                                                    if (typeof openSingleBookSubscriptionCheckout === 'function') {
                                                        openSingleBookSubscriptionCheckout();
                                                    } else if (typeof startSingleBookCheckoutFlow === 'function') {
                                                        startSingleBookCheckoutFlow();
                                                    } else {
                                                        const bk = singleBookPreviewData?.book || singleBookCheckoutModal || {};
                                                        const bookId = bk.id || bk.Id || singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id;
                                                        const title = bk.itemName || bk.ItemName || bk.title || 'Single Book';
                                                        const price = Number(singleBookPreviewData?.price ?? singleBookCheckoutModal?.price ?? singleBookCheckoutModal?.Price ?? bk.price ?? 0);
                                                        const days = Number(selectedAccessDays || 365);

                                                        const checkoutItem = {
                                                            id: bookId,
                                                            planName: `Single Book: ${title}`,
                                                            price,
                                                            validityInDays: days,
                                                            billingPeriod: `${days} Days Access`,
                                                            raw: { ...bk, bookId, validityDays: days }
                                                        };

                                                        if (typeof setCheckoutContext === 'function') {
                                                            setCheckoutContext({ type: 'single-book', validityDays: days, item: checkoutItem });
                                                        }
                                                        if (typeof setSelectedCheckoutPlan === 'function') {
                                                            setSelectedCheckoutPlan(checkoutItem);
                                                        }
                                                        if (typeof setSingleBookCheckoutModal === 'function') {
                                                            setSingleBookCheckoutModal(null);
                                                        }
                                                        if (typeof changeNavState === 'function') {
                                                            changeNavState({ activeTab: 'subscription-checkout' });
                                                        }
                                                        if (typeof setActiveTab === 'function') {
                                                            setActiveTab('subscription-checkout');
                                                        }
                                                    }
                                                }}
                                                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-black px-8 py-3.5 rounded-xl text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2">
                                                <i className="fa-solid fa-unlock-keyhole"></i>
                                                {isPurchasingSingleBook
                                                    ? 'Unlocking Book...'
                                                    : `Confirm Purchase (₹${singleBookPreviewData?.price ?? singleBookCheckoutModal.price ?? singleBookCheckoutModal.Price}) & Read`}
                                            </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* CUSTOMER FULL PROFILE MODAL */}
            {isLoadingCustomerFullProfile && (
                <div className="fixed inset-0 bg-slate-950/60 z-[95] flex items-center justify-center text-white font-bold text-xs gap-2">
                    <i className="fa-solid fa-spinner fa-spin text-2xl text-amber-400"></i>
                    <span>Loading Customer Complete Profile...</span>
                </div>
            )}

            {viewingCustomerFullProfile && (
                <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[95] flex items-center justify-center p-2 md:p-6 overflow-y-auto">
                    <div className="bg-slate-100 w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-300 overflow-hidden my-auto max-h-[94vh] flex flex-col">
                        <div className="bg-[#0d233a] text-white px-6 py-4 flex items-center justify-between shrink-0 border-b border-slate-700">
                            <div className="flex items-center gap-2.5">
                                <i className="fa-solid fa-id-card text-amber-400 text-lg"></i>
                                <span className="font-black text-sm md:text-base uppercase tracking-wide">
                                    Customer Complete Profile — {viewingCustomerFullProfile.profile.custName}
                                </span>
                            </div>
                            <button
                                onClick={() => setViewingCustomerFullProfile(null)}
                                className="bg-[#be1e2d] hover:bg-red-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
                                ✕ Close Profile
                            </button>
                        </div>

                        <div className="p-4 md:p-8 overflow-y-auto space-y-6">
                            <div className="w-full bg-gradient-to-r from-[#0d233a] via-[#133150] to-[#163554] px-6 md:px-8 py-6 text-white rounded-2xl shadow flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                <div className="flex items-center gap-5">
                                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-[#be1e2d] border-4 border-white/25 flex items-center justify-center font-black text-3xl text-white shadow-xl shrink-0">
                                        {viewingCustomerFullProfile.profile.custName ? viewingCustomerFullProfile.profile.custName[0].toUpperCase() : 'U'}
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <h2 className="text-2xl font-black leading-tight">{viewingCustomerFullProfile.profile.custName || 'Reader Account'}</h2>
                                            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-extrabold px-3 py-0.5 rounded-full uppercase">
                                                Reader Account
                                            </span>
                                        </div>
                                        <p className="text-xs text-gray-200 flex items-center gap-2">
                                            <i className="fa-solid fa-envelope text-red-400"></i> {viewingCustomerFullProfile.profile.emailId || 'N/A'}
                                        </p>
                                        <p className="text-xs text-gray-300 font-mono">Customer ID: {viewingCustomerFullProfile.profile.custId}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
                                <div>
                                    <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-3 flex items-center gap-2 border-b pb-2">
                                        <i className="fa-solid fa-user-gear text-[#be1e2d]"></i> Personal Details
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Full Name</span>
                                            <span className="font-extrabold text-slate-800 text-sm">{viewingCustomerFullProfile.profile.custName || 'N/A'}</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Mobile Number</span>
                                            <span className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                                                <i className="fa-solid fa-phone text-emerald-600"></i> {viewingCustomerFullProfile.profile.mobileNo || 'N/A'}
                                            </span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Email Address</span>
                                            <span className="font-extrabold text-slate-800 text-sm">{viewingCustomerFullProfile.profile.emailId || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-3 flex items-center gap-2 border-b pb-2">
                                        <i className="fa-solid fa-location-dot text-[#be1e2d]"></i> Address Information
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70 md:col-span-2">
                                            <span className="text-slate-400 font-bold block mb-1">Address Details</span>
                                            <span className="font-bold text-slate-800 block text-sm">{viewingCustomerFullProfile.profile.address1 || 'N/A'}</span>
                                            {viewingCustomerFullProfile.profile.address2 && <span className="text-slate-600 block mt-0.5">{viewingCustomerFullProfile.profile.address2}</span>}
                                            {viewingCustomerFullProfile.profile.landmark && <span className="text-slate-500 text-xs block mt-1"><i className="fa-solid fa-map-pin me-1 text-red-500"></i>Landmark: {viewingCustomerFullProfile.profile.landmark}</span>}
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">State & Country</span>
                                            <span className="font-extrabold text-slate-800 text-sm">{viewingCustomerFullProfile.profile.state || 'N/A'}, {viewingCustomerFullProfile.profile.country}</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Postal / Pincode</span>
                                            <span className="font-mono font-extrabold text-indigo-700 text-sm">{viewingCustomerFullProfile.profile.postalCode || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                                <h3 className="text-base font-black text-[#0d233a] flex items-center gap-2 border-b pb-3">
                                    <i className="fa-solid fa-crown text-amber-500"></i>
                                    Active Subscription Plans & Included Books ({viewingCustomerFullProfile.plans?.length || 0})
                                </h3>

                                {(!viewingCustomerFullProfile.plans || viewingCustomerFullProfile.plans.length === 0) ? (
                                    <p className="text-xs text-slate-500 italic">Is customer ke paas abhi koi Subscription Plan active nahi hai.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {viewingCustomerFullProfile.plans.map((planItem, pIdx) => {
                                            const startStr = new Date(planItem.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                                            const endStr = new Date(planItem.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

                                            return (
                                                <div key={pIdx} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/70">
                                                    <div className="bg-gradient-to-r from-[#0d233a] to-[#1b3b5c] text-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-base font-black text-amber-400">{planItem.planName}</span>
                                                                <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${planItem.isActive ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-red-500/20 text-red-300 border border-red-400/40'}`}>
                                                                    {planItem.isActive ? `Active • ${planItem.remainingDays} Days Left` : 'Expired'}
                                                                </span>
                                                            </div>
                                                            <p className="text-[11px] text-slate-300 font-mono mt-0.5">
                                                                Order ID: {planItem.transactionId || 'N/A'} • Paid: ₹{planItem.amountPaid} ({planItem.billingPeriod})
                                                            </p>
                                                        </div>
                                                        <div className="bg-slate-900/60 border border-slate-700 rounded-lg px-4 py-2 flex items-center gap-4 text-xs">
                                                            <div>
                                                                <span className="text-[9px] text-slate-400 block uppercase font-bold">Active From</span>
                                                                <span className="font-extrabold text-emerald-400">{startStr}</span>
                                                            </div>
                                                            <i className="fa-solid fa-arrow-right text-slate-500"></i>
                                                            <div>
                                                                <span className="text-[9px] text-slate-400 block uppercase font-bold">Valid Till</span>
                                                                <span className="font-extrabold text-amber-300">{endStr}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {planItem.books && planItem.books.length > 0 && (
                                                        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                            {planItem.books.map((bk, bIdx) => (
                                                                <div key={bIdx} className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center gap-2.5">
                                                                    <img src={bk.coverImage || '/images/default-cover.png'} alt={bk.itemName} className="w-10 h-14 object-cover rounded border shrink-0" />
                                                                    <div className="min-w-0">
                                                                        <h4 className="font-bold text-xs text-slate-900 truncate">{bk.itemName}</h4>
                                                                        <p className="text-[10px] text-slate-500 truncate">{bk.authorName}</p>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {viewingCustomerFullProfile.bundles && viewingCustomerFullProfile.bundles.length > 0 && (
                                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                                    <h3 className="text-base font-black text-[#0d233a] flex items-center gap-2 border-b pb-3">
                                        <i className="fa-solid fa-layer-group text-indigo-600"></i>
                                        Purchased Book Bundles ({viewingCustomerFullProfile.bundles.length})
                                    </h3>
                                    <div className="space-y-3">
                                        {viewingCustomerFullProfile.bundles.map((bnd, idx) => (
                                            <div key={idx} className="border border-indigo-200 rounded-xl overflow-hidden bg-indigo-50/30 p-4">
                                                <div className="flex justify-between items-center font-bold text-xs text-indigo-950 mb-2">
                                                    <span><i className="fa-solid fa-box-open text-amber-500 me-1.5"></i>{bnd.bundleName}</span>
                                                    <span className="font-mono">Paid: ₹{bnd.amountPaid}</span>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                                    {(bnd.books || []).map((bk, bIdx) => (
                                                        <div key={bIdx} className="bg-white border rounded p-2 text-xs font-bold truncate">
                                                            {bk.itemName}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                                <div className="flex items-center justify-between border-b pb-3">
                                    <h3 className="text-base font-black text-[#0d233a] flex items-center gap-2">
                                        <i className="fa-solid fa-book-bookmark text-[#be1e2d]"></i>
                                        My Library & Continue Reading ({viewingCustomerFullProfile.library?.length || 0})
                                    </h3>
                                </div>

                                {(!viewingCustomerFullProfile.library || viewingCustomerFullProfile.library.length === 0) ? (
                                    <p className="text-xs text-slate-500 italic">Customer ne abhi tak koi book padhna shuru nahi kiya hai.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                        {viewingCustomerFullProfile.library.map((item, idx) => {
                                            const totalPg = item.totalPages || 1;
                                            const lastPg = item.lastReadPage || 1;
                                            const progressPct = Math.min(Math.round((lastPg / totalPg) * 100), 100);

                                            return (
                                                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                                                    <div className="flex gap-3">
                                                        <img src={item.coverImage || '/images/default-cover.png'} alt={item.itemName} className="w-12 h-16 object-cover rounded border shrink-0" />
                                                        <div className="min-w-0 flex-1">
                                                            <span className="text-[9px] font-black uppercase bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded">{item.categoryCode || 'HOMEO'}</span>
                                                            <h4 className="font-bold text-xs text-slate-900 truncate mt-1">{item.itemName}</h4>
                                                            <p className="text-[10px] text-slate-500 truncate">by {item.authorName}</p>
                                                            <p className="text-[10px] font-bold text-[#be1e2d] mt-1">Page {lastPg} of {totalPg}</p>
                                                        </div>
                                                    </div>
                                                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${progressPct}%` }}></div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function BulkGridFormContainer({ categoriesList, languagesList, authorsList, vendorsList, onSuccess, onCancel }) {
    const createEmptyRow = () => ({
        itemNo: '',
        isbn: '',
        itemName: '',
        categoryCode: categoriesList.length > 0 ? (categoriesList[0].categoryCode || categoriesList[0].CategoryCode) : '',
        authorName: authorsList.length > 0 ? authorsList[0].name : '',
        vendorName: '',
        language: languagesList.length > 0 ? (languagesList[0].name || languagesList[0].languageName) : 'English',
        price: '',
        noOfPages: '',
        mainPdf: null,
        coverImage: null
    });

    const [rows, setRows] = React.useState([createEmptyRow()]);
    const [isUploading, setIsUploading] = React.useState(false);
    const [pasteText, setPasteText] = React.useState('');
    const [showPasteBox, setShowPasteBox] = React.useState(false);

    const handleRowChange = (index, field, value) => {
        const updated = [...rows];
        updated[index][field] = value;
        setRows(updated);
    };

    const handleAddRow = () => {
        setRows([...rows, createEmptyRow()]);
    };

    const handleRemoveRow = (index) => {
        if (rows.length <= 1) {
            alert("There must be at least 1 row.");
            return;
        }
        setRows(rows.filter((_, i) => i !== index));
    };

    const handleDownloadExcelTemplate = () => {
        if (!window.XLSX) {
            alert("The Excel library is loading. Please try again in 2 seconds.");
            return;
        }

        const sampleCat = categoriesList.length > 0
            ? (categoriesList[0].categoryName || categoriesList[0].CategoryName || 'Homoeopathy')
            : 'Homoeopathy';
        const sampleAuth = authorsList.length > 0
            ? (authorsList[0].name || 'Dr. Samuel Hahnemann')
            : 'Dr. Samuel Hahnemann';
        const sampleLang = languagesList.length > 0
            ? (languagesList[0].name || languagesList[0].languageName || 'English')
            : 'English';

        const sampleData = [
            {
                "ISBN Number": "9788131901234",
                "Book Name": "Organon of Medicine",
                "Author Name": sampleAuth,
                "Language Name": sampleLang,
                "Categories Name": sampleCat,
                "Page": 320,
                "Vendor Name": "B. Jain Group",
                "Price": 499
            }
        ];

        const ws = window.XLSX.utils.json_to_sheet(sampleData);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "BooksBulkTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Books_Template.xlsx");
    };

    const handleExcelFileUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        if (!window.XLSX) {
            alert("The Excel library has not loaded. Please refresh the page with Ctrl+Shift+R.");
            return;
        }

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const data = new Uint8Array(evt.target.result);
                const workbook = window.XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const jsonRows = window.XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

                if (!jsonRows || jsonRows.length === 0) {
                    alert("The Excel sheet is empty! Please fill in at least 1 book row.");
                    return;
                }

                const getCol = (row, possibleHeaders) => {
                    const keys = Object.keys(row);
                    for (const h of possibleHeaders) {
                        const matchKey = keys.find(k => k.trim().toLowerCase() === h.toLowerCase());
                        if (matchKey !== undefined && String(row[matchKey]).trim() !== "") {
                            return String(row[matchKey]).trim();
                        }
                    }
                    return "";
                };

                const defaultCatCode = categoriesList.length > 0
                    ? (categoriesList[0].categoryCode || categoriesList[0].CategoryCode || '')
                    : '';
                const defaultAuthorName = authorsList.length > 0 ? authorsList[0].name : '';
                const defaultLangName = languagesList.length > 0
                    ? (languagesList[0].name || languagesList[0].languageName || 'English')
                    : 'English';

                const importedRows = jsonRows.map((row) => {
                    const itemNo = getCol(row, ["item code", "code", "book code", "itemno"]);
                    const isbn = getCol(row, ["isbn number", "isbn", "isbn no"]);
                    const itemName = getCol(row, ["book name", "item name", "title", "book"]);
                    const authorRaw = getCol(row, ["author name", "auther name", "author", "auther"]);
                    const langRaw = getCol(row, ["language name", "language", "lang"]);
                    const catRaw = getCol(row, ["categories name", "category name", "category", "catgories name", "categories"]);
                    const pagesRaw = getCol(row, ["page", "pages", "no of pages", "total pages"]);
                    const vendorRaw = getCol(row, ["vendor name", "vendor", "publisher"]);
                    const priceRaw = getCol(row, ["price", "mrp", "amount", "price (₹)"]);

                    let matchedCatCode = defaultCatCode;
                    if (catRaw && categoriesList.length > 0) {
                        const foundCat = categoriesList.find(c =>
                            (c.categoryName || c.CategoryName || '').toLowerCase() === catRaw.toLowerCase() ||
                            (c.categoryCode || c.CategoryCode || '').toLowerCase() === catRaw.toLowerCase()
                        );
                        if (foundCat) {
                            matchedCatCode = foundCat.categoryCode || foundCat.CategoryCode;
                        }
                    }

                    let matchedAuthor = defaultAuthorName;
                    if (authorRaw && authorsList.length > 0) {
                        const foundAuth = authorsList.find(a =>
                            (a.name || '').toLowerCase() === authorRaw.toLowerCase()
                        );
                        matchedAuthor = foundAuth ? foundAuth.name : authorRaw;
                    }

                    let matchedLang = defaultLangName;
                    if (langRaw && languagesList.length > 0) {
                        const foundLang = languagesList.find(l =>
                            (l.name || l.languageName || '').toLowerCase() === langRaw.toLowerCase()
                        );
                        matchedLang = foundLang ? (foundLang.name || foundLang.languageName) : langRaw;
                    }

                    return {
                        itemNo: itemNo,
                        isbn: isbn,
                        itemName: itemName,
                        categoryCode: matchedCatCode,
                        authorName: matchedAuthor,
                        vendorName: vendorRaw || '',
                        language: matchedLang,
                        price: priceRaw || '',
                        noOfPages: pagesRaw || '',
                        mainPdf: null,
                        coverImage: null
                    };
                }).filter(r => r.itemName.length > 0 || r.isbn.length > 0);

                if (importedRows.length === 0) {
                    alert("The Excel columns don't match! Please use the column headers from the Sample Excel.");
                    return;
                }

                setRows(importedRows);
                alert(`${importedRows.length} The books have been loaded into the table from the Excel file! Now attach the PDF files and click 'Upload All Books.`);
            } catch (err) {
                console.error("Excel read error:", err);
                alert("There was an error reading the Excel file. Please upload a valid .xlsx or .csv file.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    const handleParseExcelPaste = () => {
        if (!pasteText || !pasteText.trim()) {
            alert("Please paste the data copied from Excel into the text area.");
            return;
        }

        const lines = pasteText.trim().split(/\r\n|\n|\r/);
        const parsedRows = [];

        lines.forEach(line => {
            if (!line.trim()) return;
            const cols = line.split('\t');

            const itemNo = cols[0] ? cols[0].trim() : '';
            const isbn = cols[1] ? cols[1].trim() : '';
            const itemName = cols[2] ? cols[2].trim() : (cols[0] ? cols[0].trim() : '');
            const price = cols[3] ? cols[3].trim() : '';
            const noOfPages = cols[4] ? cols[4].trim() : '';

            parsedRows.push({
                itemNo: itemNo,
                isbn: isbn,
                itemName: itemName,
                categoryCode: categoriesList.length > 0 ? (categoriesList[0].categoryCode || categoriesList[0].CategoryCode) : '',
                authorName: authorsList.length > 0 ? authorsList[0].name : '',
                vendorName: '',
                language: languagesList.length > 0 ? (languagesList[0].name || languagesList[0].languageName) : 'English',
                price: price,
                noOfPages: noOfPages,
                mainPdf: null,
                coverImage: null
            });
        });

        if (parsedRows.length > 0) {
            setRows(parsedRows);
            setPasteText('');
            setShowPasteBox(false);
            alert(`${parsedRows.length} Rows have been imported successfully from Excel! You can now upload the files.`);
        }
    };

    const handleSubmitGrid = async (e) => {
        e.preventDefault();

        const validRows = rows.filter(r => r.itemName && r.itemName.trim().length > 0);
        if (validRows.length === 0) {
            alert("Please fill in the Book Name for at least 1 book!");
            return;
        }

        setIsUploading(true);
        const formData = new FormData();

        validRows.forEach((r, idx) => {
            formData.append(`Books[${idx}].ItemNo`, r.itemNo ? r.itemNo.trim() : '');
            formData.append(`Books[${idx}].ISBN`, r.isbn ? r.isbn.trim() : 'N/A');
            formData.append(`Books[${idx}].ItemName`, r.itemName.trim());
            formData.append(`Books[${idx}].CategoryCode`, r.categoryCode);
            formData.append(`Books[${idx}].AuthorName`, r.authorName);
            formData.append(`Books[${idx}].VendorName`, r.vendorName || '');
            formData.append(`Books[${idx}].Language`, r.language);
            formData.append(`Books[${idx}].Price`, r.price || '0');
            formData.append(`Books[${idx}].NoOfPages`, r.noOfPages || '1');
            if (r.mainPdf) formData.append(`Books[${idx}].MainPdf`, r.mainPdf);
            if (r.coverImage) formData.append(`Books[${idx}].CoverImage`, r.coverImage);
        });

        try {
            const res = await fetch('/api/author/book/bulk-upload-grid', {
                method: 'POST',
                body: formData
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) {
                onSuccess(data.message);
            } else {
                alert(data.message || `Bulk Grid Upload Failed (${res.status}).`);
            }
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <form onSubmit={handleSubmitGrid} className="space-y-4 text-xs">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-blue-950 text-xs">
                        <i className="fa-solid fa-file-excel text-emerald-600 text-lg"></i>
                        <span>Attach Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-blue-800 mt-1">
                        Excel Headers: <strong>ISBN Number | Book Name | Author Name | Language Name | Categories Name | Page | Vendor Name | Price</strong>
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={handleDownloadExcelTemplate}
                        className="bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm transition cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>

                    <label className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded text-xs shadow transition cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={handleExcelFileUpload}
                            className="hidden"
                        />
                    </label>
                </div>
            </div>

            <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-300 space-y-3">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <i className="fa-solid fa-file-excel text-emerald-700 text-lg"></i>
                        <span className="font-bold text-slate-800 text-xs">
                            Quick Excel Copy-Paste Import
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowPasteBox(!showPasteBox)}
                        className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded text-xs transition cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-paste"></i>
                        {showPasteBox ? 'Hide Paste Box' : 'Paste Excel Data Here'}
                    </button>
                </div>

                {showPasteBox && (
                    <div className="space-y-2 pt-2 border-t border-emerald-200">
                        <p className="text-[11px] text-slate-600">
                            Excel sheet se in columns ko copy karein: <strong className="text-emerald-800">[Item Code | ISBN | Book Name | Price | Pages]</strong> aur niche paste karke Process button par click karein.
                        </p>
                        <textarea
                            rows={4}
                            value={pasteText}
                            onChange={(e) => setPasteText(e.target.value)}
                            placeholder="Excel se copy kiya hua data yahan Ctrl+V karein..."
                            className="w-full p-2 border border-slate-300 rounded font-mono text-xs bg-white outline-none focus:border-emerald-600"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={handleParseExcelPaste}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer">
                                <i className="fa-solid fa-check me-1"></i> Process & Auto-Fill Table
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="overflow-x-auto border border-slate-300 rounded-lg shadow-sm bg-white">
                <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-300 sticky top-0 z-10">
                        <tr>
                            <th className="p-2 w-10 text-center">#</th>
                            <th className="p-2 min-w-[120px]">Item Code</th>
                            <th className="p-2 min-w-[130px]">ISBN</th>
                            <th className="p-2 min-w-[200px]">Book Name *</th>
                            <th className="p-2 min-w-[150px]">Category *</th>
                            <th className="p-2 min-w-[150px]">Author Name</th>
                            <th className="p-2 min-w-[150px]">Vendor Name</th>
                            <th className="p-2 min-w-[110px]">Language</th>
                            <th className="p-2 min-w-[90px]">Price (₹) *</th>
                            <th className="p-2 min-w-[80px]">Pages *</th>
                            <th className="p-2 min-w-[160px]">PDF File (Optional)</th>
                            <th className="p-2 min-w-[160px]">Cover Image</th>
                            <th className="p-2 w-12 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{idx + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        placeholder="Optional Code"
                                        value={row.itemNo}
                                        onChange={e => handleRowChange(idx, 'itemNo', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-mono uppercase bg-slate-50"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        placeholder="978-XXXXX"
                                        value={row.isbn}
                                        onChange={e => handleRowChange(idx, 'isbn', e.target.value)}
                                        className="w-full border rounded px-2 py-1"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="Enter New Book Name *"
                                        value={row.itemName}
                                        onChange={e => handleRowChange(idx, 'itemName', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-bold text-slate-800 focus:border-emerald-600 outline-none"
                                    />
                                </td>
                                <td className="p-1">
                                    <select
                                        value={row.categoryCode}
                                        onChange={e => handleRowChange(idx, 'categoryCode', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-semibold">
                                        {categoriesList.map(c => (
                                            <option key={c.categoryCode || c.CategoryCode} value={c.categoryCode || c.CategoryCode}>
                                                {c.categoryName || c.CategoryName}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="p-1">
                                    <select
                                        value={row.authorName}
                                        onChange={e => handleRowChange(idx, 'authorName', e.target.value)}
                                        className="w-full border rounded px-2 py-1">
                                        {authorsList.map(a => (
                                            <option key={a.id || a.name} value={a.name}>
                                                {a.name}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        list={`vendors-datalist-row-${idx}`}
                                        placeholder="Enter Vendor Name"
                                        value={row.vendorName}
                                        onChange={e => handleRowChange(idx, 'vendorName', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-semibold bg-emerald-50/50 outline-none focus:border-emerald-600"
                                    />
                                    <datalist id={`vendors-datalist-row-${idx}`}>
                                        {vendorsList && vendorsList.map(v => {
                                            const vName = v.name || v.Name || v.vendorName || v.VendorName;
                                            return <option key={v.id || v.Id} value={vName} />;
                                        })}
                                    </datalist>
                                </td>
                                <td className="p-1">
                                    <select
                                        value={row.language}
                                        onChange={e => handleRowChange(idx, 'language', e.target.value)}
                                        className="w-full border rounded px-2 py-1">
                                        {languagesList.map(l => (
                                            <option key={l.id || l.name} value={l.name || l.languageName}>
                                                {l.name || l.languageName}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="p-1">
                                    <input
                                        type="number"
                                        required
                                        placeholder="499"
                                        value={row.price}
                                        onChange={e => handleRowChange(idx, 'price', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-bold text-emerald-700 text-center"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="number"
                                        required
                                        placeholder="100"
                                        value={row.noOfPages}
                                        onChange={e => handleRowChange(idx, 'noOfPages', e.target.value)}
                                        className="w-full border rounded px-2 py-1 text-center"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="file"
                                        accept="application/pdf"
                                        onChange={e => handleRowChange(idx, 'mainPdf', e.target.files[0])}
                                        className="w-full text-[10px]"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={e => handleRowChange(idx, 'coverImage', e.target.files[0])}
                                        className="w-full text-[10px]"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveRow(idx)}
                                        className="text-red-500 hover:text-red-700 p-1 font-bold cursor-pointer"
                                        title="Delete Row">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between pt-2">
                <button
                    type="button"
                    onClick={handleAddRow}
                    className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-4 py-2 rounded shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-emerald-400"></i> Add Another Book Row
                </button>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="bg-gray-200 hover:bg-gray-300 text-slate-700 font-bold px-5 py-2 rounded text-xs cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isUploading}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2 rounded shadow text-xs cursor-pointer flex items-center gap-2">
                        <i className="fa-solid fa-cloud-arrow-up"></i>
                        {isUploading ? 'Uploading All Books...' : 'Upload All Books'}
                    </button>
                </div>
            </div>
        </form>
    );
}

// ==========================================
// BULK AUTHOR GRID CONTAINER
// ==========================================
function BulkAuthorGridContainer({ onSuccess, onCancel }) {
    const [rows, setRows] = React.useState([{ authorName: '' }]);
    const [isUploading, setIsUploading] = React.useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const valid = rows.filter(r => r.authorName.trim());
        if (!valid.length) return alert("Kam se kam 1 Author Name zaroori hai.");

        setIsUploading(true);
        try {
            const res = await fetch('/api/authors/bulk-upload-grid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(valid)
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) onSuccess(data.message);
            else alert(data.message || `Bulk Upload Failed (${res.status}).`);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDownloadAuthorTemplate = () => {
        if (!window.XLSX) return alert("Excel library load ho rahi hai, 2 second baad try karein.");
        const ws = window.XLSX.utils.json_to_sheet([
            { "Author Name": "Dr. Samuel Hahnemann" },
            { "Author Name": "Dr. William Boericke" }
        ]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "AuthorsTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Authors_Template.xlsx");
    };

    const handleAuthorExcelUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!window.XLSX) return alert("Excel library load nahi hui hai. Page refresh karein.");

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const wb = window.XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
                const jsonRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
                const parsed = jsonRows.map(row => {
                    const keys = Object.keys(row);
                    const matchKey = keys.find(k => ["author name", "auther name", "author", "name"].includes(k.trim().toLowerCase())) || keys[0];
                    return { authorName: matchKey ? String(row[matchKey]).trim() : "" };
                }).filter(r => r.authorName.length > 0);

                if (parsed.length === 0) return alert("Excel sheet mein koi valid Author Name nahi mila.");
                setRows(parsed);
                alert(`${parsed.length} Authors Excel se load ho gaye hain! Ab 'Upload All Authors' par click karein.`);
            } catch (err) {
                alert("Excel file padhne mein error aaya.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-blue-950 text-xs">
                        <i className="fa-solid fa-file-excel text-blue-600 text-lg"></i>
                        <span>Attach Authors Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-blue-800 mt-1">Excel Column Header: <strong>Author Name</strong></p>
                </div>
                <div className="flex items-center gap-2.5">
                    <button type="button" onClick={handleDownloadAuthorTemplate} className="bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>
                    <label className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleAuthorExcelUpload} className="hidden" />
                    </label>
                </div>
            </div>
            <div className="border border-slate-300 rounded bg-white overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 p-2 font-bold uppercase text-slate-700">
                        <tr>
                            <th className="p-2 w-12 text-center">#</th>
                            <th className="p-2">Author Name *</th>
                            <th className="p-2 w-16 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((r, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{i + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Dr. Samuel Hahnemann"
                                        value={r.authorName}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].authorName = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 font-bold text-slate-800 outline-none focus:border-blue-500"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setRows(rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows)}
                                        className="text-red-500 hover:text-red-700 font-bold p-1 cursor-pointer">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center pt-2">
                <button
                    type="button"
                    onClick={() => setRows([...rows, { authorName: '' }])}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded font-bold shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-blue-400"></i> Add Another Row
                </button>
                <div className="flex gap-2">
                    <button type="button" onClick={onCancel} className="bg-gray-200 hover:bg-gray-300 text-slate-700 px-4 py-2 rounded font-bold text-xs cursor-pointer">Cancel</button>
                    <button type="submit" disabled={isUploading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-bold shadow text-xs cursor-pointer">
                        {isUploading ? 'Uploading...' : 'Upload All Authors'}
                    </button>
                </div>
            </div>
        </form>
    );
}

// ==========================================
// BULK CATEGORY GRID CONTAINER
// ==========================================
function BulkCategoryGridContainer({ onSuccess, onCancel }) {
    const [rows, setRows] = React.useState([{ categoryName: '', description: '' }]);
    const [isUploading, setIsUploading] = React.useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const valid = rows.filter(r => r.categoryName.trim());
        if (!valid.length) return alert("Kam se kam 1 Category Name zaroori hai.");

        setIsUploading(true);
        try {
            const res = await fetch('/api/category/bulk-upload-grid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(valid)
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) onSuccess(data.message);
            else alert(data.message || `Bulk Upload Failed (${res.status}).`);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDownloadCategoryTemplate = () => {
        if (!window.XLSX) return alert("Excel library load ho rahi hai, 2 second baad try karein.");
        const ws = window.XLSX.utils.json_to_sheet([
            { "Categories Name": "Homoeopathy", "Description": "Core Homoeopathic Literature" },
            { "Categories Name": "Materia Medica", "Description": "Drug Pictures & Remedies" }
        ]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "CategoriesTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Categories_Template.xlsx");
    };

    const handleCategoryExcelUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!window.XLSX) return alert("Excel library load nahi hui hai. Page refresh karein.");

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const wb = window.XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
                const jsonRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
                const parsed = jsonRows.map(row => {
                    const keys = Object.keys(row);
                    const nameKey = keys.find(k => ["categories name", "category name", "catgories name", "category", "name"].includes(k.trim().toLowerCase())) || keys[0];
                    const descKey = keys.find(k => ["description", "desc", "details"].includes(k.trim().toLowerCase()));
                    return {
                        categoryName: nameKey ? String(row[nameKey]).trim() : "",
                        description: descKey ? String(row[descKey]).trim() : ""
                    };
                }).filter(r => r.categoryName.length > 0);

                if (parsed.length === 0) return alert("Excel sheet mein koi valid Category Name nahi mila.");
                setRows(parsed);
                alert(`${parsed.length} Categories Excel se load ho gayi hain! Ab 'Upload All Categories' par click karein.`);
            } catch (err) {
                alert("Excel file padhne mein error aaya.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-amber-50 p-4 rounded-lg border border-amber-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-amber-950 text-xs">
                        <i className="fa-solid fa-file-excel text-amber-600 text-lg"></i>
                        <span>Attach Categories Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-amber-800 mt-1">Excel Column Headers: <strong>Categories Name | Description</strong></p>
                </div>
                <div className="flex items-center gap-2.5">
                    <button type="button" onClick={handleDownloadCategoryTemplate} className="bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>
                    <label className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleCategoryExcelUpload} className="hidden" />
                    </label>
                </div>
            </div>
            <div className="border border-slate-300 rounded bg-white overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 p-2 font-bold uppercase text-slate-700">
                        <tr>
                            <th className="p-2 w-12 text-center">#</th>
                            <th className="p-2 min-w-[200px]">Category Name *</th>
                            <th className="p-2 min-w-[300px]">Description</th>
                            <th className="p-2 w-16 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((r, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{i + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Homoeopathy"
                                        value={r.categoryName}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].categoryName = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 font-bold text-amber-900 outline-none focus:border-amber-500"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        placeholder="Optional Category Description"
                                        value={r.description}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].description = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 outline-none"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setRows(rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows)}
                                        className="text-red-500 hover:text-red-700 font-bold p-1 cursor-pointer">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center pt-2">
                <button
                    type="button"
                    onClick={() => setRows([...rows, { categoryName: '', description: '' }])}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded font-bold shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-amber-400"></i> Add Another Row
                </button>
                <div className="flex gap-2">
                    <button type="button" onClick={onCancel} className="bg-gray-200 hover:bg-gray-300 text-slate-700 px-4 py-2 rounded font-bold text-xs cursor-pointer">Cancel</button>
                    <button type="submit" disabled={isUploading} className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2 rounded font-bold shadow text-xs cursor-pointer">
                        {isUploading ? 'Uploading...' : 'Upload All Categories'}
                    </button>
                </div>
            </div>
        </form>
    );
}

// ==========================================
// BULK LANGUAGE GRID CONTAINER
// ==========================================
function BulkLanguageGridContainer({ onSuccess, onCancel }) {
    const [rows, setRows] = React.useState([{ languageName: '' }]);
    const [isUploading, setIsUploading] = React.useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const valid = rows.filter(r => r.languageName.trim());
        if (!valid.length) return alert("Kam se kam 1 Language Name zaroori hai.");

        setIsUploading(true);
        try {
            const res = await fetch('/api/language/bulk-upload-grid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(valid)
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) onSuccess(data.message);
            else alert(data.message || `Bulk Upload Failed (${res.status}).`);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDownloadLanguageTemplate = () => {
        if (!window.XLSX) return alert("Excel library load ho rahi hai, 2 second baad try karein.");
        const ws = window.XLSX.utils.json_to_sheet([
            { "Language Name": "English" },
            { "Language Name": "Hindi" },
            { "Language Name": "German" }
        ]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "LanguagesTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Languages_Template.xlsx");
    };

    const handleLanguageExcelUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!window.XLSX) return alert("Excel library load nahi hui hai. Page refresh karein.");

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const wb = window.XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
                const jsonRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
                const parsed = jsonRows.map(row => {
                    const keys = Object.keys(row);
                    const matchKey = keys.find(k => ["language name", "language", "lang", "name"].includes(k.trim().toLowerCase())) || keys[0];
                    return { languageName: matchKey ? String(row[matchKey]).trim() : "" };
                }).filter(r => r.languageName.length > 0);

                if (parsed.length === 0) return alert("Excel sheet mein koi valid Language Name nahi mila.");
                setRows(parsed);
                alert(`${parsed.length} Languages Excel se load ho gayi hain! Ab 'Upload All Languages' par click karein.`);
            } catch (err) {
                alert("Excel file padhne mein error aaya.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-indigo-950 text-xs">
                        <i className="fa-solid fa-file-excel text-indigo-600 text-lg"></i>
                        <span>Attach Languages Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-indigo-800 mt-1">Excel Column Header: <strong>Language Name</strong></p>
                </div>
                <div className="flex items-center gap-2.5">
                    <button type="button" onClick={handleDownloadLanguageTemplate} className="bg-white hover:bg-indigo-100 text-indigo-900 border border-indigo-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>
                    <label className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleLanguageExcelUpload} className="hidden" />
                    </label>
                </div>
            </div>
            <div className="border border-slate-300 rounded bg-white overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 p-2 font-bold uppercase text-slate-700">
                        <tr>
                            <th className="p-2 w-12 text-center">#</th>
                            <th className="p-2">Language Name *</th>
                            <th className="p-2 w-16 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((r, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{i + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. German"
                                        value={r.languageName}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].languageName = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 font-bold text-indigo-900 outline-none focus:border-indigo-500"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setRows(rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows)}
                                        className="text-red-500 hover:text-red-700 font-bold p-1 cursor-pointer">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center pt-2">
                <button
                    type="button"
                    onClick={() => setRows([...rows, { languageName: '' }])}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded font-bold shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-indigo-400"></i> Add Another Row
                </button>
                <div className="flex gap-2">
                    <button type="button" onClick={onCancel} className="bg-gray-200 hover:bg-gray-300 text-slate-700 px-4 py-2 rounded font-bold text-xs cursor-pointer">Cancel</button>
                    <button type="submit" disabled={isUploading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded font-bold shadow text-xs cursor-pointer">
                        {isUploading ? 'Uploading...' : 'Upload All Languages'}
                    </button>
                </div>
            </div>
        </form>
    );
}

const containerElement = document.getElementById('root') || document.getElementById('main-app-container');
if (containerElement) {
    const root = ReactDOM.createRoot(containerElement);
    root.render(<App />);
}