"""
Master asset templates for Utang Piutang app.
Calculates pixel-perfect geometry, responsive typography, and crisp iconography.
"""

def get_icon_svg(transparent_bg=False, scale_factor=1.0, is_circle_clip=False):
    """
    Generate master SVG for the app icon (1024x1024).
    transparent_bg: for Android adaptive foreground (true = transparent canvas).
    scale_factor: scaling of the central emblem (0.68 for adaptive safe zone).
    is_circle_clip: for Android round launcher icon.
    """
    bg_elements = ""
    if not transparent_bg:
        bg_elements = """
    <!-- Background Canvas -->
    <rect width="1024" height="1024" fill="url(#bgGradient)" />
    <rect width="1024" height="1024" fill="url(#radialSpotlight)" />
    <!-- Fine ambient grid texture -->
    <circle cx="512" cy="512" r="440" stroke="url(#gridStroke)" stroke-width="2" fill="none" stroke-dasharray="10 16" opacity="0.35" />
    <circle cx="512" cy="512" r="360" stroke="url(#gridStroke)" stroke-width="1.5" fill="none" opacity="0.25" />
    <circle cx="512" cy="512" r="280" stroke="url(#gridStroke)" stroke-width="1.5" fill="none" stroke-dasharray="6 10" opacity="0.25" />
        """

    clip_def = ""
    clip_attr = ""
    if is_circle_clip:
        clip_def = """
        <clipPath id="circleClip">
          <circle cx="512" cy="512" r="480" />
        </clipPath>
        """
        clip_attr = 'clip-path="url(#circleClip)"'

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <!-- Background Gradients -->
    <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#022422" />
      <stop offset="35%" stop-color="#064e48" />
      <stop offset="70%" stop-color="#0f766e" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>

    <radialGradient id="radialSpotlight" cx="50%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.35" />
      <stop offset="55%" stop-color="#0f766e" stop-opacity="0.10" />
      <stop offset="100%" stop-color="#011615" stop-opacity="0.55" />
    </radialGradient>

    <linearGradient id="gridStroke" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#5eead4" />
      <stop offset="100%" stop-color="#115e59" />
    </linearGradient>

    <!-- Card / Shield Plate Gradient -->
    <linearGradient id="plateGradient" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#0d5953" stop-opacity="0.96" />
      <stop offset="50%" stop-color="#06403c" stop-opacity="0.98" />
      <stop offset="100%" stop-color="#022422" stop-opacity="1" />
    </linearGradient>

    <linearGradient id="plateRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#5eead4" stop-opacity="0.85" />
      <stop offset="40%" stop-color="#14b8a6" stop-opacity="0.35" />
      <stop offset="80%" stop-color="#0f766e" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.55" />
    </linearGradient>

    <!-- Emerald Flow: Piutang (Receivables / Incoming Cash) -->
    <linearGradient id="emeraldFlow" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#047857" />
      <stop offset="30%" stop-color="#10b981" />
      <stop offset="70%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#a7f3d0" />
    </linearGradient>

    <!-- Amber Flow: Utang (Payables / Settlement / Trust) -->
    <linearGradient id="amberFlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#d97706" />
      <stop offset="35%" stop-color="#f59e0b" />
      <stop offset="70%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#fef08a" />
    </linearGradient>

    <!-- Central Coin Bezel Gradient -->
    <linearGradient id="coinBezel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2dd4bf" />
      <stop offset="30%" stop-color="#0f766e" />
      <stop offset="70%" stop-color="#042f2e" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>

    <!-- Coin Inner Core -->
    <radialGradient id="coinCore" cx="45%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#0d5953" />
      <stop offset="60%" stop-color="#042a28" />
      <stop offset="100%" stop-color="#011615" />
    </radialGradient>

    <!-- Rp Monogram Typography Gradients -->
    <linearGradient id="rpWhiteGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="40%" stop-color="#f0fdfa" />
      <stop offset="100%" stop-color="#ccfbf1" />
    </linearGradient>

    <!-- Drop Shadows -->
    <filter id="heavyShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="28" stdDeviation="36" flood-color="#001413" flood-opacity="0.75" />
    </filter>

    <filter id="flowShadowEmerald" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#059669" flood-opacity="0.5" />
    </filter>

    <filter id="flowShadowAmber" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#d97706" flood-opacity="0.5" />
    </filter>

    <filter id="coinShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="16" stdDeviation="24" flood-color="#001211" flood-opacity="0.7" />
    </filter>

    <filter id="glowPulse" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="14" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    {clip_def}
  </defs>

  <g {clip_attr}>
    {bg_elements}

    <!-- Transformed Hero Emblem Group -->
    <g transform="translate(512, 512) scale({scale_factor}) translate(-512, -512)">

      <!-- Main Squircle Elevated Shield -->
      <g filter="url(#heavyShadow)">
        <rect x="180" y="180" width="664" height="664" rx="172" fill="url(#plateGradient)" stroke="url(#plateRim)" stroke-width="5" />
        <path d="M 230 220 Q 512 210 794 220" stroke="#ffffff" stroke-opacity="0.22" stroke-width="3" stroke-linecap="round" fill="none" />
      </g>

      <!-- STREAM 1: Emerald Flow (Piutang / Receivables) -->
      <g filter="url(#flowShadowEmerald)">
        <path d="M 280 610 C 230 480 280 330 410 260 C 470 228 540 228 610 250" 
              fill="none" stroke="url(#emeraldFlow)" stroke-width="44" stroke-linecap="round" />
        <path d="M 618 215 L 664 268 L 594 286 Z" fill="#a7f3d0" />
      </g>

      <!-- STREAM 2: Sunset Amber Flow (Utang / Payables) -->
      <g filter="url(#flowShadowAmber)">
        <path d="M 744 414 C 794 544 744 694 614 764 C 554 796 484 796 414 774" 
              fill="none" stroke="url(#amberFlow)" stroke-width="44" stroke-linecap="round" />
        <path d="M 406 809 L 360 756 L 430 738 Z" fill="#fef08a" />
      </g>

      <!-- Central Luminous Medallion Coin -->
      <g filter="url(#coinShadow)">
        <circle cx="512" cy="512" r="176" fill="url(#coinBezel)" stroke="url(#plateRim)" stroke-width="3" />
        <circle cx="512" cy="512" r="162" fill="url(#coinCore)" />
        <circle cx="512" cy="512" r="148" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-dasharray="6 12" stroke-opacity="0.45" />
        <circle cx="512" cy="512" r="138" fill="none" stroke="#5eead4" stroke-width="1" stroke-opacity="0.25" />
        <ellipse cx="512" cy="385" rx="90" ry="24" fill="#ffffff" fill-opacity="0.12" />

        <!-- BESPOKE SCULPTED 'Rp' VECTOR GLYPH -->
        <g id="rpSculpted" filter="url(#glowPulse)">
          <!-- Capital 'R' -->
          <path d="M 408 420 L 444 420 C 448 420 450 422 450 426 L 450 604 C 450 608 448 610 444 610 L 408 610 C 404 610 402 608 402 604 L 402 426 C 402 422 404 420 408 420 Z" 
                fill="url(#rpWhiteGrad)" />
          <path d="M 444 420 L 498 420 C 532 420 554 440 554 472 C 554 504 532 524 498 524 L 444 524 Z M 448 450 L 448 494 L 494 494 C 512 494 524 485 524 472 C 524 459 512 450 494 450 Z" 
                fill="url(#rpWhiteGrad)" />
          <path d="M 488 518 L 546 606 C 548 609 552 610 556 610 L 596 610 C 601 610 603 606 600 602 L 536 512 C 522 514 506 516 488 518 Z" 
                fill="url(#rpWhiteGrad)" />

          <!-- Lowercase 'p' -->
          <path d="M 570 472 L 602 472 C 605 472 607 474 607 477 L 607 638 C 607 641 605 643 602 643 L 570 643 C 567 643 565 641 565 638 L 565 477 C 565 474 567 472 570 472 Z" 
                fill="url(#rpWhiteGrad)" />
          <path d="M 602 472 C 632 472 654 492 654 522 C 654 552 632 572 602 572 L 598 572 L 598 472 Z M 602 498 L 602 546 C 618 546 628 537 628 522 C 628 507 618 498 602 498 Z" 
                fill="url(#rpWhiteGrad)" />
        </g>

        <!-- Balance Indicator Gems -->
        <circle cx="346" cy="336" r="16" fill="#34d399" filter="url(#glowPulse)" />
        <circle cx="346" cy="336" r="8" fill="#ffffff" opacity="0.8" />

        <circle cx="678" cy="688" r="16" fill="#fbbf24" filter="url(#glowPulse)" />
        <circle cx="678" cy="688" r="8" fill="#ffffff" opacity="0.8" />
      </g>
    </g>
  </g>
</svg>"""


def get_splash_svg(width, height, is_landscape=False):
    """
    Generate proportional, responsive SVG for splash screens.
    """
    base_dim = min(width, height)
    
    # Proportional emblem size
    if is_landscape:
        emblem_scale = (base_dim * 0.40) / 1024.0
        emblem_cy = int(height * 0.38)
    else:
        emblem_scale = (base_dim * 0.46) / 1024.0
        emblem_cy = int(height * 0.40)
        
    emblem_cx = int(width * 0.5)

    title_size = max(24, int(base_dim * 0.055))
    tagline_size = max(11, int(title_size * 0.40))
    badge_size = max(9, int(title_size * 0.32))

    emblem_radius_px = int(512 * emblem_scale)
    title_y = emblem_cy + emblem_radius_px + int(title_size * 1.3)
    tagline_y = title_y + int(tagline_size * 1.8)
    badge_y = height - max(30, int(height * 0.07))

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">
  <defs>
    <!-- Background Gradients -->
    <linearGradient id="splashBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#011b1a" />
      <stop offset="35%" stop-color="#043834" />
      <stop offset="70%" stop-color="#0d5953" />
      <stop offset="100%" stop-color="#0f766e" />
    </linearGradient>

    <radialGradient id="splashAura" cx="50%" cy="{int(emblem_cy/height*100)}%" r="60%">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.30" />
      <stop offset="45%" stop-color="#0f766e" stop-opacity="0.10" />
      <stop offset="100%" stop-color="#011413" stop-opacity="0.6" />
    </radialGradient>

    <linearGradient id="plateGradient" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#0d5953" stop-opacity="0.95" />
      <stop offset="50%" stop-color="#06403c" stop-opacity="0.98" />
      <stop offset="100%" stop-color="#022422" stop-opacity="1" />
    </linearGradient>

    <linearGradient id="plateRim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#5eead4" stop-opacity="0.8" />
      <stop offset="40%" stop-color="#14b8a6" stop-opacity="0.3" />
      <stop offset="80%" stop-color="#0f766e" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.5" />
    </linearGradient>

    <linearGradient id="emeraldFlow" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#047857" />
      <stop offset="30%" stop-color="#10b981" />
      <stop offset="70%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#a7f3d0" />
    </linearGradient>

    <linearGradient id="amberFlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#d97706" />
      <stop offset="35%" stop-color="#f59e0b" />
      <stop offset="70%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#fef08a" />
    </linearGradient>

    <linearGradient id="coinBezel" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2dd4bf" />
      <stop offset="30%" stop-color="#0f766e" />
      <stop offset="70%" stop-color="#042f2e" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>

    <radialGradient id="coinCore" cx="45%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#0d5953" />
      <stop offset="60%" stop-color="#042a28" />
      <stop offset="100%" stop-color="#011615" />
    </radialGradient>

    <linearGradient id="titleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="100%" stop-color="#e6fffa" />
    </linearGradient>

    <linearGradient id="rpWhiteGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="40%" stop-color="#f0fdfa" />
      <stop offset="100%" stop-color="#ccfbf1" />
    </linearGradient>

    <filter id="heavyShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="28" stdDeviation="36" flood-color="#001413" flood-opacity="0.8" />
    </filter>

    <filter id="flowShadowEmerald" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#059669" flood-opacity="0.5" />
    </filter>

    <filter id="flowShadowAmber" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#d97706" flood-opacity="0.5" />
    </filter>

    <filter id="coinShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="16" stdDeviation="24" flood-color="#001211" flood-opacity="0.75" />
    </filter>

    <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="3" stdDeviation="6" flood-color="#011b1a" flood-opacity="0.75" />
    </filter>
  </defs>

  <!-- Deep Background -->
  <rect width="{width}" height="{height}" fill="url(#splashBg)" />
  <rect width="{width}" height="{height}" fill="url(#splashAura)" />

  <!-- Ambient Light Orbs -->
  <circle cx="{int(width*0.2)}" cy="{int(height*0.2)}" r="{int(base_dim*0.25)}" fill="#14b8a6" opacity="0.08" />
  <circle cx="{int(width*0.8)}" cy="{int(height*0.7)}" r="{int(base_dim*0.28)}" fill="#0f766e" opacity="0.12" />

  <!-- Centered Hero Emblem -->
  <g transform="translate({emblem_cx}, {emblem_cy}) scale({emblem_scale}) translate(-512, -512)">
    <g filter="url(#heavyShadow)">
      <rect x="180" y="180" width="664" height="664" rx="172" fill="url(#plateGradient)" stroke="url(#plateRim)" stroke-width="5" />
      <path d="M 230 220 Q 512 210 794 220" stroke="#ffffff" stroke-opacity="0.22" stroke-width="3" stroke-linecap="round" fill="none" />
    </g>

    <!-- Reciprocal Flow Streams -->
    <g filter="url(#flowShadowEmerald)">
      <path d="M 280 610 C 230 480 280 330 410 260 C 470 228 540 228 610 250" 
            fill="none" stroke="url(#emeraldFlow)" stroke-width="44" stroke-linecap="round" />
      <path d="M 618 215 L 664 268 L 594 286 Z" fill="#a7f3d0" />
    </g>

    <g filter="url(#flowShadowAmber)">
      <path d="M 744 414 C 794 544 744 694 614 764 C 554 796 484 796 414 774" 
            fill="none" stroke="url(#amberFlow)" stroke-width="44" stroke-linecap="round" />
      <path d="M 406 809 L 360 756 L 430 738 Z" fill="#fef08a" />
    </g>

    <!-- Medallion Coin -->
    <g filter="url(#coinShadow)">
      <circle cx="512" cy="512" r="176" fill="url(#coinBezel)" stroke="url(#plateRim)" stroke-width="3" />
      <circle cx="512" cy="512" r="162" fill="url(#coinCore)" />
      <circle cx="512" cy="512" r="148" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-dasharray="6 12" stroke-opacity="0.45" />
      <circle cx="512" cy="512" r="138" fill="none" stroke="#5eead4" stroke-width="1" stroke-opacity="0.25" />
      <ellipse cx="512" cy="385" rx="90" ry="24" fill="#ffffff" fill-opacity="0.12" />

      <!-- Sculpted Rp Glyph -->
      <g id="rpSculptedSplash">
        <path d="M 408 420 L 444 420 C 448 420 450 422 450 426 L 450 604 C 450 608 448 610 444 610 L 408 610 C 404 610 402 608 402 604 L 402 426 C 402 422 404 420 408 420 Z" fill="url(#rpWhiteGrad)" />
        <path d="M 444 420 L 498 420 C 532 420 554 440 554 472 C 554 504 532 524 498 524 L 444 524 Z M 448 450 L 448 494 L 494 494 C 512 494 524 485 524 472 C 524 459 512 450 494 450 Z" fill="url(#rpWhiteGrad)" />
        <path d="M 488 518 L 546 606 C 548 609 552 610 556 610 L 596 610 C 601 610 603 606 600 602 L 536 512 C 522 514 506 516 488 518 Z" fill="url(#rpWhiteGrad)" />
        <path d="M 570 472 L 602 472 C 605 472 607 474 607 477 L 607 638 C 607 641 605 643 602 643 L 570 643 C 567 643 565 641 565 638 L 565 477 C 565 474 567 472 570 472 Z" fill="url(#rpWhiteGrad)" />
        <path d="M 602 472 C 632 472 654 492 654 522 C 654 552 632 572 602 572 L 598 572 L 598 472 Z M 602 498 L 602 546 C 618 546 628 537 628 522 C 628 507 618 498 602 498 Z" fill="url(#rpWhiteGrad)" />
      </g>

      <circle cx="346" cy="336" r="16" fill="#34d399" />
      <circle cx="346" cy="336" r="8" fill="#ffffff" opacity="0.8" />
      <circle cx="678" cy="688" r="16" fill="#fbbf24" />
      <circle cx="678" cy="688" r="8" fill="#ffffff" opacity="0.8" />
    </g>
  </g>

  <!-- Typography: App Title -->
  <text x="{emblem_cx}" y="{title_y}" 
        font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', Roboto, sans-serif" 
        font-size="{title_size}" 
        font-weight="800" 
        letter-spacing="1.5" 
        fill="url(#titleGrad)" 
        text-anchor="middle" 
        filter="url(#textShadow)">Utang Piutang</text>

  <!-- Typography: Tagline -->
  <text x="{emblem_cx}" y="{tagline_y}" 
        font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', Roboto, sans-serif" 
        font-size="{tagline_size}" 
        font-weight="600" 
        letter-spacing="2" 
        fill="#99f6e4" 
        text-anchor="middle" 
        opacity="0.92"
        filter="url(#textShadow)">CATATAN RAPI • PIKIRAN TENANG</text>

  <!-- Bottom Trust Badge -->
  <g transform="translate({emblem_cx}, {badge_y})" opacity="0.8">
    <text x="0" y="0" 
          font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', Roboto, sans-serif" 
          font-size="{badge_size}" 
          font-weight="500" 
          letter-spacing="1" 
          text-anchor="middle"
          fill="#5eead4">&#x1F512; Aman &bull; Offline-First &bull; Terenkripsi</text>
  </g>
</svg>"""


def get_favicon_svg():
    """
    Generate high-contrast, razor-sharp SVG favicon for browser tabs.
    Optimized for visibility at 16px to 64px.
    """
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <defs>
    <linearGradient id="favBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#022422" />
      <stop offset="50%" stop-color="#0f766e" />
      <stop offset="100%" stop-color="#14b8a6" />
    </linearGradient>
    <linearGradient id="favEmerald" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#a7f3d0" />
    </linearGradient>
    <linearGradient id="favAmber" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#fef08a" />
    </linearGradient>
  </defs>

  <!-- Base Squircle -->
  <rect width="128" height="128" rx="32" fill="url(#favBg)" />
  <rect x="2" y="2" width="124" height="124" rx="30" fill="none" stroke="#5eead4" stroke-width="2" stroke-opacity="0.4" />

  <!-- Reciprocal Flow Rings -->
  <!-- Emerald Flow (Top) -->
  <path d="M 34 76 C 26 58 34 38 52 30 C 62 26 72 26 80 30" 
        fill="none" stroke="url(#favEmerald)" stroke-width="8" stroke-linecap="round" />
  <polygon points="82,24 88,32 78,35" fill="#a7f3d0" />

  <!-- Amber Flow (Bottom) -->
  <path d="M 94 52 C 102 70 94 90 76 98 C 66 102 56 102 48 98" 
        fill="none" stroke="url(#favAmber)" stroke-width="8" stroke-linecap="round" />
  <polygon points="46,104 40,96 50,93" fill="#fef08a" />

  <!-- Central Coin Disc -->
  <circle cx="64" cy="64" r="26" fill="#042f2e" stroke="#2dd4bf" stroke-width="2" />

  <!-- Bold Rp Glyphs for micro clarity -->
  <g fill="#ffffff">
    <!-- R -->
    <path d="M 50 51 L 55 51 C 60 51 63 54 63 58 C 63 62 60 65 55 65 L 50 65 Z M 47 48 L 56 48 C 62 48 66 52 66 58 C 66 63 62 67 57 67 L 67 80 L 62 80 L 53 68 L 50 68 L 50 80 L 47 80 Z" />
    <!-- p -->
    <path d="M 69 56 L 72 56 L 72 84 L 69 84 Z M 72 56 C 76 56 79 59 79 64 C 79 69 76 72 72 72 L 72 69 C 74 69 76 67 76 64 C 76 61 74 59 72 59 Z" />
  </g>
</svg>"""


def get_notification_vector_xml():
    """
    Generate Android ic_stat_notify.xml (monochrome white vector on transparent).
    Matches the app's circular balance flow and Rp symbol in clean 24dp format.
    """
    return """<?xml version="1.0" encoding="utf-8"?>
<!-- Ikon status bar notifikasi resmi Utang Piutang.
     Monokrom putih di atas transparan sesuai Android Notification Guidelines.
     Android otomatis mewarnai ikon ini dengan iconColor (#0F766E). -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <!-- Lingkaran siklus luar (aliran piutang & utang) -->
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M12,2A10,10 0,0,0 2,12A10,10 0,0,0 12,22A10,10 0,0,0 22,12A10,10 0,0,0 12,2Z M12,4A8,8 0,0,1 20,12A8,8 0,0,1 12,20A8,8 0,0,1 4,12A8,8 0,0,1 12,4Z" />
    <!-- Panah siklus atas (arus masuk) -->
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M16.5,4.5L14,2V4H10V5H14V7L16.5,4.5Z" />
    <!-- Panah siklus bawah (arus keluar/pelunasan) -->
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M7.5,19.5L10,22V20H14V19H10V17L7.5,19.5Z" />
    <!-- Huruf R sederhana di tengah -->
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M8.5,8H12C13.1,8 14,8.9 14,10C14,11.1 13.1,12 12,12H10.5V16H8.5V8ZM10.5,10.5H11.8C12.2,10.5 12.5,10.3 12.5,10C12.5,9.7 12.2,9.5 11.8,9.5H10.5V10.5Z" />
    <!-- Kaki R -->
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M11.8,11.8L14.2,16H12.2L10.2,12.2H11.8V11.8Z" />
    <!-- Titik indikator kecil -->
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M15.5,15A1,1 0,1,1 15.5,13A1,1 0,0,1 15.5,15Z" />
</vector>
"""
