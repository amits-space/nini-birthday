/* =========================================
   1. CHECK IF REDUCED MOTION IS ENABLED
   ========================================= */
var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =========================================
   2. PREPARE SVG PATHS FOR SELF DRAWING
   Measures every SVG outline and hides it using strokeDashoffset.
   ========================================= */
function prepareSketches() {
  var allSketches = document.querySelectorAll(".sketchSvg");

  for (var i = 0; i < allSketches.length; i++) {
    var svg = allSketches[i];
    var shapes = svg.querySelectorAll("path, circle, rect, ellipse, line, polyline, polygon");

    for (var j = 0; j < shapes.length; j++) {
      var shape = shapes[j];
      var strokeValue = shape.getAttribute("stroke");

      if (strokeValue && strokeValue !== "none" && typeof shape.getTotalLength === "function") {
        var length = Math.ceil(shape.getTotalLength());
        shape.dataset.pathLength = length;

        if (!prefersReducedMotion) {
          shape.style.strokeDasharray = length;
          shape.style.strokeDashoffset = length;
        }
      }
    }

    if (prefersReducedMotion) {
      svg.classList.add("isDrawn");
    }
  }
}

/* =========================================
   3. ANIMATE ONE SKETCH DRAWING ITSELF
   ========================================= */
function drawSketch(svg) {
  if (!svg || svg.classList.contains("isDrawn")) {
    return;
  }

  svg.classList.add("isDrawn");

  if (prefersReducedMotion) {
    return;
  }

  var shapes = svg.querySelectorAll("path, circle, rect, ellipse, line, polyline, polygon");
  var strokeIndex = 0;

  for (var i = 0; i < shapes.length; i++) {
    var shape = shapes[i];
    if (shape.dataset.pathLength) {
      var delaySeconds = Math.min(strokeIndex * 0.06, 0.7);
      shape.style.transition = "stroke-dashoffset 0.9s ease-out " + delaySeconds + "s";
      shape.style.strokeDashoffset = "0";
      strokeIndex++;
    }
  }
}

/* =========================================
   4. RESET ALL SKETCHES SO THEY CAN REPLAY
   ========================================= */
function resetAllSketches() {
  var allSketches = document.querySelectorAll(".sketchSvg");

  for (var i = 0; i < allSketches.length; i++) {
    var svg = allSketches[i];
    svg.classList.remove("isDrawn");

    var shapes = svg.querySelectorAll("path, circle, rect, ellipse, line, polyline, polygon");
    for (var j = 0; j < shapes.length; j++) {
      var shape = shapes[j];
      if (shape.dataset.pathLength) {
        shape.style.transition = "none";
        shape.style.strokeDashoffset = shape.dataset.pathLength;
      }
    }
  }
}

/* =========================================
   5. SCROLL OBSERVER FOR CARDS AND SKETCHES
   Fades and slides sections in over 0.8s, and triggers SVG drawing.
   ========================================= */
var scrollObserver = null;

function startScrollObserver() {
  var sections = document.querySelectorAll(".revealOnScroll");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    for (var i = 0; i < sections.length; i++) {
      sections[i].classList.add("isVisible");
      var innerSketches = sections[i].querySelectorAll(".sketchSvg");
      for (var j = 0; j < innerSketches.length; j++) {
        drawSketch(innerSketches[j]);
      }
    }
    return;
  }

  scrollObserver = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (entry.isIntersecting) {
        entry.target.classList.add("isVisible");

        var sketches = entry.target.querySelectorAll(".sketchSvg");
        for (var j = 0; j < sketches.length; j++) {
          drawSketch(sketches[j]);
        }

        scrollObserver.unobserve(entry.target);
      }
    }
  }, {
    threshold: 0.16
  });

  for (var k = 0; k < sections.length; k++) {
    scrollObserver.observe(sections[k]);
  }
}

/* =========================================
   6. PARALLAX STARS AND SCROLL FOLLOWER STAR
   ========================================= */
function setupScrollParallax() {
  if (prefersReducedMotion) {
    return;
  }

  var slowLayer = document.getElementById("parallaxLayerSlow");
  var fastLayer = document.getElementById("parallaxLayerFast");
  var trackerStar = document.getElementById("scrollTrackerStar");
  var isTicking = false;

  function updatePositions() {
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    var progress = maxScroll > 0 ? Math.min(Math.max(scrollY / maxScroll, 0), 1) : 0;

    if (slowLayer) {
      slowLayer.style.transform = "translateY(" + (-scrollY * 0.08) + "px)";
    }
    if (fastLayer) {
      fastLayer.style.transform = "translateY(" + (-scrollY * 0.18) + "px)";
    }
    if (trackerStar) {
      var travelY = progress * (window.innerHeight * 0.68);
      var rotation = progress * 360;
      trackerStar.style.transform = "translateY(" + travelY + "px) rotate(" + rotation + "deg)";
    }

    isTicking = false;
  }

  window.addEventListener("scroll", function () {
    if (!isTicking) {
      window.requestAnimationFrame(updatePositions);
      isTicking = true;
    }
  }, { passive: true });

  updatePositions();
}

/* =========================================
   7. REPLAY BUTTON HANDLER
   Resets all sketch animations and re-triggers visible ones.
   ========================================= */
function setupReplayButton() {
  var replayButton = document.getElementById("replayButton");
  if (!replayButton) {
    return;
  }

  replayButton.addEventListener("click", function () {
    if (prefersReducedMotion) {
      window.scrollTo({ top: 0 });
      return;
    }

    if (scrollObserver) {
      scrollObserver.disconnect();
    }

    var sections = document.querySelectorAll(".revealOnScroll");
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].id !== "closingSection") {
        sections[i].classList.remove("isVisible");
      }
    }

    resetAllSketches();

    // Force browser layout flush before re-observing so animations replay cleanly
    void document.body.offsetWidth;

    window.requestAnimationFrame(function () {
      startScrollObserver();
    });
  });
}

/* =========================================
   8. MAKE A WISH BUTTON AND CSS CONFETTI BURST
   ========================================= */
function spawnConfettiBurst(originElement) {
  if (prefersReducedMotion) {
    return;
  }

  var container = document.getElementById("confettiContainer");
  if (!container) {
    return;
  }

  var rect = originElement.getBoundingClientRect();
  var startX = rect.left + rect.width / 2;
  var startY = rect.top + rect.height / 2;

  var pastelColors = ["#F8C8DC", "#C8F0E0", "#E0D4F7", "#FFDAB9", "#FFE680"];
  var shapeClasses = ["confettiCircle", "confettiDiamond", "confettiTriangle", ""];
  var pieceCount = 38;

  for (var i = 0; i < pieceCount; i++) {
    var piece = document.createElement("div");
    var shapeClass = shapeClasses[i % shapeClasses.length];
    var color = pastelColors[i % pastelColors.length];
    var size = 8 + Math.floor(Math.random() * 7);

    piece.className = "confettiPiece " + shapeClass;
    piece.style.left = startX + "px";
    piece.style.top = startY + "px";
    piece.style.width = size + "px";
    piece.style.height = size + "px";

    if (shapeClass === "confettiTriangle") {
      piece.style.color = color;
    } else {
      piece.style.backgroundColor = color;
      piece.style.border = "1.5px solid #4A3F35";
    }

    var angle = (Math.PI * 2 * i) / pieceCount + (Math.random() - 0.5) * 0.4;
    var speed = 90 + Math.random() * 140;
    var txMid = Math.cos(angle) * speed;
    var tyMid = Math.sin(angle) * speed - 90;
    var txEnd = txMid + (Math.random() - 0.5) * 90;
    var tyEnd = tyMid + 260 + Math.random() * 120;

    piece.style.setProperty("--txMid", txMid.toFixed(1) + "px");
    piece.style.setProperty("--tyMid", tyMid.toFixed(1) + "px");
    piece.style.setProperty("--txEnd", txEnd.toFixed(1) + "px");
    piece.style.setProperty("--tyEnd", tyEnd.toFixed(1) + "px");
    piece.style.animationDelay = (Math.random() * 0.12).toFixed(2) + "s";

    container.appendChild(piece);

    (function (elementToRemove) {
      setTimeout(function () {
        if (elementToRemove.parentNode) {
          elementToRemove.parentNode.removeChild(elementToRemove);
        }
      }, 2600);
    })(piece);
  }
}

function setupWishButton() {
  var wishButton = document.getElementById("wishButton");
  var wishBubble = document.getElementById("wishBubble");

  if (!wishButton || !wishBubble) {
    return;
  }

  wishButton.addEventListener("click", function () {
    spawnConfettiBurst(wishButton);

    wishBubble.classList.remove("isShown");
    void wishBubble.offsetWidth;
    wishBubble.classList.add("isShown");
  });
}

/* =========================================
   9. INITIALIZE EVERYTHING ON PAGE LOAD
   ========================================= */
document.addEventListener("DOMContentLoaded", function () {
  prepareSketches();
  startScrollObserver();
  setupScrollParallax();
  setupReplayButton();
  setupWishButton();
});
