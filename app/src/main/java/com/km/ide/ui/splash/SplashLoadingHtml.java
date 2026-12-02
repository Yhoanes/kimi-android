package com.km.ide.ui.splash;

import android.webkit.WebView;

/**
 * Renders the official Kimi Code brand emblem (exact BrandLogo.vue vector)
 * + subtle three-dot loader while CoreInstaller / Kimi Code Host starts up.
 */
public final class SplashLoadingHtml {

    private static final String KIMI_LOGO_SVG =
            "<svg class=\"km-logo\" viewBox=\"0 0 120 120\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"Kimi Code\">"
            + "<rect width=\"120\" height=\"120\" rx=\"27\" fill=\"#000000\"/>"
            + "<defs>"
            + "<radialGradient id=\"km-face\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(55.9622 55.1402) scale(37.9251)\">"
            + "<stop stop-color=\"#117DFB\"/>"
            + "<stop offset=\"0.759254\" stop-color=\"#449BFF\"/>"
            + "<stop offset=\"1\" stop-color=\"#77B6FF\"/>"
            + "</radialGradient>"
            + "</defs>"
            + "<path d=\"M 55.9622 22.2352 C 76.6537 22.2352 93.4274 39.0089 93.4274 59.7004 C 93.4274 80.3918 76.6537 97.1656 55.9622 97.1656 C 35.2708 97.1656 18.4971 80.3918 18.4971 59.7004 C 18.4971 39.0089 35.2708 22.2352 55.9622 22.2352 Z\" fill=\"#2389FF\"/>"
            + "<path d=\"M 55.9622 22.2352 C 76.6537 22.2352 93.4274 39.0089 93.4274 59.7004 C 93.4274 80.3918 76.6537 97.1656 55.9622 97.1656 C 35.2708 97.1656 18.4971 80.3918 18.4971 59.7004 C 18.4971 39.0089 35.2708 22.2352 55.9622 22.2352 Z\" fill=\"url(#km-face)\"/>"
            + "<g class=\"km-eyes\" fill=\"#ffffff\">"
            + "<path d=\"M 51.5123 45.0209 C 51.1532 42.4064 52.9647 39.9981 55.5585 39.6419 C 58.1522 39.2856 60.546 41.1163 60.9051 43.7309 L 61.9986 51.6926 C 62.3576 54.3072 60.5461 56.7154 57.9523 57.0717 C 55.3586 57.4279 52.9648 55.5972 52.6058 52.9827 L 51.5123 45.0209 Z\"/>"
            + "<path d=\"M 71.2214 42.5099 C 70.8803 40.0261 72.4961 37.7527 74.8305 37.432 C 77.1649 37.1114 79.3338 38.865 79.675 41.3488 L 80.7138 48.9125 C 81.0549 51.3963 79.4391 53.6697 77.1047 53.9904 C 74.7703 54.311 72.6014 52.5573 72.2603 50.0736 L 71.2214 42.5099 Z\"/>"
            + "</g>"
            + "<rect x=\"16.9412\" y=\"69.1764\" width=\"85.7647\" height=\"28.0588\" rx=\"3.112\" fill=\"#002E58\"/>"
            + "<path d=\"M 24 77.8235 L 31.8773 82.3715 C 32.5257 82.7458 32.5257 83.6816 31.8773 84.0559 L 24 88.6039\" stroke=\"#ffffff\" stroke-width=\"3.5294\" stroke-linecap=\"round\"/>"
            + "<path d=\"M 40.4116 89.647 H 48.1917\" stroke=\"#007CFF\" stroke-width=\"3.5294\" stroke-linecap=\"round\"/>"
            + "<path d=\"M 94.8071 21.2797 C 98.2016 21.2797 100.953 24.0314 100.953 27.4259 C 100.953 30.8204 98.2016 33.5722 94.8071 33.5722 L 89.384 33.5722 C 88.9846 33.5722 88.6609 33.2484 88.6609 32.8491 L 88.6609 27.4259 C 88.6609 24.0314 91.4126 21.2797 94.8071 21.2797 Z\" fill=\"#1783FF\"/>"
            + "</svg>";

    private SplashLoadingHtml() {
    }

    public static String getLoadingHtml(String foregroundColor, String backgroundColor) {
        return "<!DOCTYPE html>\n"
                + "<html>\n"
                + "<head>\n"
                + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n"
                + "<style>\n"
                + "  :root { --bg: " + backgroundColor + "; --fg: " + foregroundColor + "; }\n"
                + "  html, body {\n"
                + "    margin: 0; padding: 0; height: 100%; width: 100%;\n"
                + "    background: var(--bg); color: var(--fg);\n"
                + "    display: flex; flex-direction: column; gap: 22px;\n"
                + "    align-items: center; justify-content: center;\n"
                + "    overflow: hidden; -webkit-user-select: none;\n"
                + "  }\n"
                + "  .km-shell {\n"
                + "    width: 96px; height: 96px; border-radius: 22px;\n"
                + "    overflow: hidden;\n"
                + "    border: 1px solid rgba(128,128,128,0.18);\n"
                + "    box-shadow: 0 18px 30px rgba(0,0,0,0.28);\n"
                + "    display: flex; align-items: center; justify-content: center;\n"
                + "  }\n"
                + "  .km-logo { width: 96px; height: 96px; display: block; }\n"
                + "  @keyframes km-blink {\n"
                + "    0%, 92%, 100% { transform: scaleY(1); }\n"
                + "    96% { transform: scaleY(0.12); }\n"
                + "  }\n"
                + "  .km-eyes {\n"
                + "    transform-box: fill-box;\n"
                + "    transform-origin: center;\n"
                + "    animation: km-blink 3.6s ease-in-out infinite;\n"
                + "  }\n"
                + "  @keyframes dot-bounce {\n"
                + "    0%, 100% { transform: translateY(0); opacity: 0.38; }\n"
                + "    25% { transform: translateY(-3px); opacity: 1; }\n"
                + "    50% { transform: translateY(0); opacity: 0.38; }\n"
                + "  }\n"
                + "  .animate-dot-bounce {\n"
                + "    display: inline-block; width: 5px; height: 5px; border-radius: 50%;\n"
                + "    background-color: #2389FF;\n"
                + "    animation: dot-bounce 1.4s ease-in-out infinite;\n"
                + "  }\n"
                + "</style>\n"
                + "</head>\n"
                + "<body>\n"
                + "  <div class=\"km-shell\">" + KIMI_LOGO_SVG + "</div>\n"
                + "  <span style=\"display:inline-flex;align-items:center;gap:6px;height:16px;padding:0 4px;\" aria-label=\"Loading\">\n"
                + "    <span class=\"animate-dot-bounce\" style=\"animation-delay:0ms;\"></span>\n"
                + "    <span class=\"animate-dot-bounce\" style=\"animation-delay:140ms;\"></span>\n"
                + "    <span class=\"animate-dot-bounce\" style=\"animation-delay:280ms;\"></span>\n"
                + "  </span>\n"
                + "</body>\n"
                + "</html>\n";
    }

    public static void load(WebView splashView, String foregroundColor, String backgroundColor) {
        if (splashView == null) {
            return;
        }
        splashView.loadDataWithBaseURL(null, getLoadingHtml(foregroundColor, backgroundColor),
                "text/html", "utf-8", null);
    }
}
