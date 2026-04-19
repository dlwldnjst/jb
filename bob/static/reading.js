import {
  layoutNextLineRange,
  materializeLineRange,
  prepareWithSegments,
  setLocale,
} from './pretext/layout.js';

setLocale('ko');

const STORY = {
  paragraphs: [
    '어린왕자의 별에는 무서운 씨앗이 있어. 바로 바오밥나무의 씨앗이지. 소행성의 흙속에는 나쁜 씨앗이 숨어 있어. 그 씨앗들은 눈에 보이지 않아. 그것들은 땅속에서 기다리다가 어느 날 아침, 햇빛을 보고 싶어서 올라와.',
    '그때 무서운 일이 생길 수 있어. 바오밥나무의 새싹은 장미 새싹과 비슷하게 보여. 구별할 수 있게 되면, 매일 아침마다 바오밥나무 새싹을 뽑아야 해. 아주 규칙적으로 말이야.',
    '일단 뽑기로 작정하면 쉬운 일이야. 새싹일 때는 장미와 구별하기만 하면 되거든. 하지만 미루면 안 돼. 미루면 별 전체를 뒤덮어 버릴 테니까.',
    '늦게 발견하면 바오밥나무가 너무 커져서 뿌리가 별을 뚫어버리고 말아. 그때는 별이 산산조각이 나고 말아. 그래서 어린왕자는 늘 별을 단장하듯, 작은 위험을 제때 뽑아내야 한다고 말했어.',
  ],
};

const FONT = '17px "Noto Serif KR", serif';
const LINE_HEIGHT = 32;
const PARAGRAPH_GAP = 18;
const TEXT_MAX_WIDTH = 620;
const TEXT_MIN_WIDTH = 260;
const FRAME_INTERVAL_MS = 120;
const GROWTH_CYCLE_MS = 30000;
const BAOBAB_VIEWBOX = {
  height: 260,
  width: 220,
  x: 0,
  y: 40,
};
const BAOBAB_CANOPY_CLUSTERS = [
  { x: 36, y: 114, rx: 17, ry: 11, fill: '#63a61d' },
  { x: 56, y: 104, rx: 18, ry: 13, fill: '#5fa118' },
  { x: 79, y: 92, rx: 21, ry: 15, fill: '#57970f' },
  { x: 101, y: 84, rx: 24, ry: 16, fill: '#5ca012' },
  { x: 124, y: 78, rx: 22, ry: 15, fill: '#5ca012' },
  { x: 147, y: 84, rx: 23, ry: 16, fill: '#57970f' },
  { x: 169, y: 94, rx: 21, ry: 15, fill: '#5ca012' },
  { x: 187, y: 108, rx: 18, ry: 12, fill: '#63a61d' },
  { x: 70, y: 112, rx: 17, ry: 11, fill: '#63a61d' },
  { x: 115, y: 102, rx: 20, ry: 13, fill: '#5ca012' },
  { x: 157, y: 110, rx: 17, ry: 11, fill: '#63a61d' },
];
const BAOBAB_CANOPY_HIGHLIGHTS = [
  { x: 75, y: 98, rx: 8, ry: 5 },
  { x: 112, y: 89, rx: 9, ry: 5 },
  { x: 147, y: 92, rx: 8, ry: 5 },
  { x: 175, y: 101, rx: 7, ry: 4 },
];
const BAOBAB_CANOPY_TOP_Y = 78;
const BAOBAB_BRANCH_SET = [
  { sx: 110, syOffset: 5, cxOffset: -14, cyOffset: -18, ex: 74, ey: 114 },
  { sx: 110, syOffset: 5, cxOffset: -24, cyOffset: -10, ex: 54, ey: 122 },
  { sx: 110, syOffset: 1, cxOffset: -9, cyOffset: -24, ex: 96, ey: 94 },
  { sx: 110, syOffset: 1, cxOffset: 9, cyOffset: -24, ex: 124, ey: 92 },
  { sx: 110, syOffset: 4, cxOffset: 22, cyOffset: -12, ex: 150, ey: 104 },
  { sx: 110, syOffset: 5, cxOffset: 30, cyOffset: -4, ex: 170, ey: 116 },
];

const state = {
  prepared: [],
  lastBucket: -1,
  lastWidth: 0,
  startedAt: 0,
};

var foxState = {
  el: null,
  x: -80,
  y: 0,
  dirty: false,
  needsDefaultPosition: true,
  contentHeight: 400,
};

var FOX_IMG_SRC = 'fox.png';
var FOX_SIZE = 80;
var FOX_WRAP_GAP = 8;

var dragState = {
  active: false,
  startX: 0,
  startY: 0,
  foxStartX: 0,
  foxStartY: 0,
};

var foxSilhouette = null;

function buildFoxSilhouette() {
  if (!foxState.el) return;
  var img = foxState.el.querySelector('img');
  if (!img || !img.complete || !img.naturalWidth) return;

  var nw = img.naturalWidth;
  var nh = img.naturalHeight;
  var scale = Math.min(FOX_SIZE / nw, FOX_SIZE / nh);
  var drawW = nw * scale;
  var drawH = nh * scale;
  var offsetX = (FOX_SIZE - drawW) / 2;
  var offsetY = (FOX_SIZE - drawH) / 2;

  var canvas = document.createElement('canvas');
  canvas.width = FOX_SIZE;
  canvas.height = FOX_SIZE;
  var ctx = canvas.getContext('2d');
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  try {
    var imageData = ctx.getImageData(0, 0, FOX_SIZE, FOX_SIZE);
  } catch(e) {
    foxSilhouette = null;
    return;
  }

  var data = imageData.data;
  foxSilhouette = [];

  for (var y = 0; y < FOX_SIZE; y++) {
    var runs = [];
    var inRun = false;
    var runStart = 0;

    for (var x = 0; x < FOX_SIZE; x++) {
      var alpha = data[(y * FOX_SIZE + x) * 4 + 3];
      if (alpha > 20) {
        if (!inRun) { inRun = true; runStart = x; }
      } else {
        if (inRun) {
          runs.push({ left: Math.max(0, runStart - 1), right: Math.min(FOX_SIZE - 1, x) });
          inRun = false;
        }
      }
    }
    if (inRun) {
      runs.push({ left: Math.max(0, runStart - 1), right: FOX_SIZE - 1 });
    }

    foxSilhouette.push(runs);
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(start, end, progress) {
  return start + (end - start) * progress;
}

function easeInOutCubic(t) {
  if (t < 0.5) return 4 * t * t * t;
  return 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function mapGrowthProgress(cycle) {
  var t = clamp(cycle, 0, 1);
  var smooth = easeInOutCubic(t);
  var frontLoaded = easeOutCubic(t);
  return lerp(smooth, frontLoaded, 0.32);
}

function onFoxDragStart(e) {
  e.preventDefault();
  var touch = e.touches ? e.touches[0] : e;
  dragState.active = true;
  dragState.startX = touch.clientX;
  dragState.startY = touch.clientY;
  dragState.foxStartX = foxState.x;
  dragState.foxStartY = foxState.y;
  foxState.el.classList.add('fox-dragging');
}

function onFoxDragMove(e) {
  if (!dragState.active) return;
  e.preventDefault();
  var touch = e.touches ? e.touches[0] : e;
  var dx = touch.clientX - dragState.startX;
  var dy = touch.clientY - dragState.startY;
  var textWidth = getTextWidth();
  foxState.x = clamp(dragState.foxStartX + dx, -FOX_SIZE / 2, textWidth - FOX_SIZE / 2);
  foxState.y = clamp(dragState.foxStartY + dy, 0, foxState.contentHeight - FOX_SIZE);
  updateFoxPosition();
  foxState.dirty = true;
}

function onFoxDragEnd() {
  if (!dragState.active) return;
  dragState.active = false;
  foxState.el.classList.remove('fox-dragging');
  foxState.dirty = true;
}

function updateFoxPosition() {
  if (!foxState.el) return;
  foxState.el.style.transform = 'translate(' + foxState.x + 'px, ' + foxState.y + 'px)';
}

function getTextWidth() {
  var content = document.getElementById('content');
  if (!content) return TEXT_MAX_WIDTH;
  var styles = window.getComputedStyle(content);
  var horizontalPadding =
    parseFloat(styles.paddingLeft || '0') +
    parseFloat(styles.paddingRight || '0');
  var availableWidth = content.clientWidth - horizontalPadding;
  return Math.max(TEXT_MIN_WIDTH, Math.min(TEXT_MAX_WIDTH, availableWidth));
}

function ensurePrepared() {
  if (state.prepared.length > 0) return;
  state.prepared = STORY.paragraphs.map(function(paragraph) {
    return prepareWithSegments(paragraph, FONT);
  });
}

function cloneCursor(cursor) {
  return {
    segmentIndex: cursor.segmentIndex,
    graphemeIndex: cursor.graphemeIndex,
  };
}

function sameCursor(a, b) {
  return a.segmentIndex === b.segmentIndex && a.graphemeIndex === b.graphemeIndex;
}

function measurePlainTextHeight(textWidth) {
  var totalHeight = 0;

  for (var pi = 0; pi < state.prepared.length; pi++) {
    if (pi > 0) totalHeight += PARAGRAPH_GAP;

    var cursor = { segmentIndex: 0, graphemeIndex: 0 };
    while (true) {
      var start = cloneCursor(cursor);
      var range = layoutNextLineRange(state.prepared[pi], start, textWidth);
      if (!range || sameCursor(start, range.end)) break;
      totalHeight += LINE_HEIGHT;
      cursor = cloneCursor(range.end);
    }
  }

  return totalHeight;
}

function getTreeSpec(progress, textWidth, plainHeight) {
  var eased = easeInOutCubic(progress);
  var maxTreeHeight = Math.min(
    Math.max(plainHeight * 0.9, 280),
    plainHeight * 0.94
  );
  var seedBottom = plainHeight - 10;
  var treeWidth = Math.round(lerp(84, Math.min(236, textWidth * 0.4), eased));
  var treeHeight = Math.round(lerp(62, maxTreeHeight, eased));
  var canopyWidth = Math.round(lerp(48, treeWidth * 0.94, eased));
  var trunkWidth = Math.round(lerp(18, treeWidth * 0.24, eased));
  var sprout = clamp(progress / 0.2, 0, 1);
  var trunk = clamp((progress - 0.12) / 0.5, 0, 1);
  var branches = clamp((progress - 0.28) / 0.32, 0, 1);
  var canopy = clamp((progress - 0.42) / 0.3, 0, 1);
  var visibleSproutHeight = Math.round(lerp(10, 52, sprout));
  var visibleTrunkHeight = Math.round(treeHeight * 0.72 * trunk);
  var visibleBranchHeight = Math.round(treeHeight * 0.1 * branches);
  var visibleCanopyHeight = Math.round(treeHeight * 0.18 * canopy);
  var wrapHeight = Math.max(
    visibleSproutHeight,
    visibleTrunkHeight + visibleBranchHeight + visibleCanopyHeight
  );
  var gap = Math.round(lerp(6, 1, eased));
  var top = Math.max(LINE_HEIGHT * 1.5, seedBottom - treeHeight);
  var wrapTop = Math.max(LINE_HEIGHT * 1.5, seedBottom - wrapHeight);

  return {
    bottom: seedBottom,
    canopyWidth: canopyWidth,
    gap: gap,
    height: treeHeight,
    left: Math.round((textWidth - treeWidth) / 2),
    progress: eased,
    top: top,
    trunkWidth: trunkWidth,
    visibleBranchHeight: visibleBranchHeight,
    visibleCanopyHeight: visibleCanopyHeight,
    visibleSproutHeight: visibleSproutHeight,
    visibleTrunkHeight: visibleTrunkHeight,
    width: treeWidth,
    wrapHeight: wrapHeight,
    wrapTop: wrapTop,
  };
}

function computeBaobabGeometry(tree) {
  var progress = tree.progress;
  var sprout = clamp(progress / 0.2, 0, 1);
  var trunk = clamp((progress - 0.12) / 0.5, 0, 1);
  var branches = clamp((progress - 0.28) / 0.32, 0, 1);
  var canopy = clamp((progress - 0.42) / 0.3, 0, 1);
  var sproutOpacity = clamp(1 - trunk * 0.8, 0, 1);
  var trunkHeight = Math.round(lerp(20, 264, trunk));
  var topY = 286 - trunkHeight;
  var trunkBaseHalf = lerp(6, 26, trunk);
  var trunkTopHalf = lerp(2, 16, trunk);
  var branchBaseY = Math.round(topY + 8);
  var branchStroke = 1.4 + branches * 3.8;
  var branchOpacity = branches.toFixed(2);
  var barkOpacity = (trunk * 0.42).toFixed(2);
  var clusterOpacity = canopy.toFixed(2);
  var clusterLightOpacity = (canopy * 0.52).toFixed(2);
  var crownLift = Math.round(lerp(0, 42, trunk));
  var branchLift = Math.round(lerp(0, 18, branches));
  var foliageLift = Math.round(lerp(0, 42, canopy));
  var canopyAnchorY = Math.round(topY - 18 - foliageLift);
  var grassOpacity = (0.16 + progress * 0.84).toFixed(2);

  return {
    barkOpacity: barkOpacity,
    branchBaseY: branchBaseY,
    branchLift: branchLift,
    branchOpacity: branchOpacity,
    branchStroke: branchStroke,
    branches: branches,
    canopy: canopy,
    canopyAnchorY: canopyAnchorY,
    clusterLightOpacity: clusterLightOpacity,
    clusterOpacity: clusterOpacity,
    crownLift: crownLift,
    foliageLift: foliageLift,
    grassOpacity: grassOpacity,
    progress: progress,
    sprout: sprout,
    sproutOpacity: sproutOpacity,
    topY: topY,
    trunk: trunk,
    trunkBaseHalf: trunkBaseHalf,
    trunkHeight: trunkHeight,
    trunkTopHalf: trunkTopHalf,
  };
}

function getRenderedTreeFrame(tree) {
  var scale = Math.min(
    tree.width / BAOBAB_VIEWBOX.width,
    tree.height / BAOBAB_VIEWBOX.height
  );
  var width = BAOBAB_VIEWBOX.width * scale;
  var height = BAOBAB_VIEWBOX.height * scale;
  return {
    height: height,
    left: tree.left + (tree.width - width) / 2,
    scale: scale,
    top: tree.top + (tree.height - height),
    width: width,
  };
}

function includeRange(bounds, minX, maxX) {
  if (!isFinite(minX) || !isFinite(maxX)) return;
  if (bounds.minX === null || minX < bounds.minX) bounds.minX = minX;
  if (bounds.maxX === null || maxX > bounds.maxX) bounds.maxX = maxX;
}

function includeEllipse(bounds, svgY, ellipse) {
  if (ellipse.ry <= 0 || ellipse.rx <= 0) return;
  var dy = svgY - ellipse.cy;
  if (Math.abs(dy) > ellipse.ry) return;
  var dx = ellipse.rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ellipse.ry * ellipse.ry)));
  includeRange(bounds, ellipse.cx - dx, ellipse.cx + dx);
}

function getBaobabVerticalBounds(geometry) {
  var top = 291;
  var bottom = 291;

  if (geometry.sprout > 0) {
    top = Math.min(top, 278 - 60 * geometry.sprout);
  }

  if (geometry.trunk > 0) {
    top = Math.min(top, geometry.topY);
  }

  for (var bi = 0; bi < BAOBAB_BRANCH_SET.length; bi++) {
    var branch = BAOBAB_BRANCH_SET[bi];
    var sy = geometry.branchBaseY + branch.syOffset;
    var cy = Math.round(lerp(
      geometry.branchBaseY + 8,
      geometry.branchBaseY + branch.cyOffset - geometry.crownLift - geometry.branchLift,
      geometry.branches
    ));
    var ey = Math.round(lerp(
      geometry.branchBaseY + 8,
      branch.ey - geometry.crownLift - geometry.branchLift,
      geometry.branches
    ));
    top = Math.min(top, sy - geometry.branchStroke, cy - geometry.branchStroke, ey - geometry.branchStroke);
    bottom = Math.max(bottom, sy + geometry.branchStroke, cy + geometry.branchStroke, ey + geometry.branchStroke);
  }

  for (var ci = 0; ci < BAOBAB_CANOPY_CLUSTERS.length; ci++) {
    var cluster = BAOBAB_CANOPY_CLUSTERS[ci];
    var cyCluster = Math.round(lerp(
      geometry.branchBaseY + 14,
      geometry.canopyAnchorY + (cluster.y - BAOBAB_CANOPY_TOP_Y),
      geometry.canopy
    ));
    var ryCluster = cluster.ry * geometry.canopy;
    top = Math.min(top, cyCluster - ryCluster);
    bottom = Math.max(bottom, cyCluster + ryCluster);
  }

  for (var hi = 0; hi < BAOBAB_CANOPY_HIGHLIGHTS.length; hi++) {
    var light = BAOBAB_CANOPY_HIGHLIGHTS[hi];
    var cyLight = Math.round(lerp(
      geometry.branchBaseY + 14,
      geometry.canopyAnchorY + (light.y - BAOBAB_CANOPY_TOP_Y),
      geometry.canopy
    ));
    var ryLight = light.ry * geometry.canopy;
    top = Math.min(top, cyLight - ryLight);
    bottom = Math.max(bottom, cyLight + ryLight);
  }

  // The crown intentionally overflows above the SVG viewBox, so don't clip to it.
  top -= 4;
  bottom += 2;

  return { bottom: bottom, top: top };
}

function shouldSkipTreeTopLine(y, tree) {
  var frame = getRenderedTreeFrame(tree);
  var geometry = computeBaobabGeometry(tree);
  if (geometry.canopy < 0.2) return false;

  var verticalBounds = getBaobabVerticalBounds(geometry);
  var visibleTop = frame.top + (verticalBounds.top - BAOBAB_VIEWBOX.y) * frame.scale - Math.max(10, LINE_HEIGHT * 0.5);
  var visibleBottom = frame.top + (verticalBounds.bottom - BAOBAB_VIEWBOX.y) * frame.scale + 2;
  var lineTop = y;
  var lineBottom = y + LINE_HEIGHT;
  var canopyEntryY = Math.max(0, visibleTop);

  if (lineBottom < visibleTop || lineTop > visibleBottom) return false;

  // Keep the first canopy-touching line empty so the crown never shares a row with text.
  return lineTop <= canopyEntryY && lineBottom >= canopyEntryY + LINE_HEIGHT * 0.32;
}

function getTreeWrapMetrics(y, tree) {
  var frame = getRenderedTreeFrame(tree);
  var lineTop = y;
  var lineBottom = y + LINE_HEIGHT;
  var lineCenter = y + LINE_HEIGHT / 2;
  var lineCenterSvgY = BAOBAB_VIEWBOX.y + (lineCenter - frame.top) / frame.scale;
  var geometry = computeBaobabGeometry(tree);
  var verticalBounds = getBaobabVerticalBounds(geometry);
  var visibleTop = frame.top + (verticalBounds.top - BAOBAB_VIEWBOX.y) * frame.scale - Math.max(10, LINE_HEIGHT * 0.5);
  var visibleBottom = frame.top + (verticalBounds.bottom - BAOBAB_VIEWBOX.y) * frame.scale + 2;
  if (lineBottom < visibleTop || lineTop > visibleBottom) return null;

  var bounds = { maxX: null, minX: null };
  var isTopCanopyLine = lineTop <= visibleTop + LINE_HEIGHT * 1.4;
  var topCanopyPad = (tree.gap + 8) / frame.scale;
  var sampleYs = [
    lineTop + 1,
    lineTop + LINE_HEIGHT * 0.2,
    lineTop + LINE_HEIGHT * 0.35,
    lineCenter,
    lineTop + LINE_HEIGHT * 0.65,
    lineTop + LINE_HEIGHT * 0.8,
    lineBottom - 1,
  ];

  for (var si = 0; si < sampleYs.length; si++) {
    var svgY = BAOBAB_VIEWBOX.y + (sampleYs[si] - frame.top) / frame.scale;

    if (svgY >= geometry.topY && svgY <= 285) {
      var trunkRatio = (svgY - geometry.topY) / Math.max(1, 285 - geometry.topY);
      var trunkHalfWidth = lerp(geometry.trunkTopHalf, geometry.trunkBaseHalf, trunkRatio);
      includeRange(bounds, 110 - trunkHalfWidth, 110 + trunkHalfWidth);
    }

    if (geometry.sprout > 0) {
      var sproutTop = 278 - 60 * geometry.sprout;
      var sproutBottom = 278;
      if (svgY >= sproutTop && svgY <= sproutBottom) {
        includeRange(bounds, 106.5, 113.5);
      }
    }

    for (var bi = 0; bi < BAOBAB_BRANCH_SET.length; bi++) {
      var branch = BAOBAB_BRANCH_SET[bi];
      var sy = geometry.branchBaseY + branch.syOffset;
      var cx = Math.round(lerp(110, 110 + branch.cxOffset, geometry.branches));
      var cy = Math.round(lerp(
        geometry.branchBaseY + 8,
        geometry.branchBaseY + branch.cyOffset - geometry.crownLift - geometry.branchLift,
        geometry.branches
      ));
      var ex = Math.round(lerp(110, branch.ex, geometry.branches));
      var ey = Math.round(lerp(
        geometry.branchBaseY + 8,
        branch.ey - geometry.crownLift - geometry.branchLift,
        geometry.branches
      ));
      var branchMinY = Math.min(sy, cy, ey) - geometry.branchStroke;
      var branchMaxY = Math.max(sy, cy, ey) + geometry.branchStroke;
      if (svgY >= branchMinY && svgY <= branchMaxY) {
        includeRange(
          bounds,
          Math.min(branch.sx, cx, ex) - geometry.branchStroke,
          Math.max(branch.sx, cx, ex) + geometry.branchStroke
        );
      }
    }

    for (var ci = 0; ci < BAOBAB_CANOPY_CLUSTERS.length; ci++) {
      var cluster = BAOBAB_CANOPY_CLUSTERS[ci];
      includeEllipse(bounds, svgY, {
        cx: cluster.x,
        cy: Math.round(lerp(
          geometry.branchBaseY + 14,
          geometry.canopyAnchorY + (cluster.y - BAOBAB_CANOPY_TOP_Y),
          geometry.canopy
        )),
        rx: cluster.rx * geometry.canopy,
        ry: cluster.ry * geometry.canopy,
      });
    }

    for (var hi = 0; hi < BAOBAB_CANOPY_HIGHLIGHTS.length; hi++) {
      var light = BAOBAB_CANOPY_HIGHLIGHTS[hi];
      includeEllipse(bounds, svgY, {
        cx: light.x,
        cy: Math.round(lerp(
          geometry.branchBaseY + 14,
          geometry.canopyAnchorY + (light.y - BAOBAB_CANOPY_TOP_Y),
          geometry.canopy
        )),
        rx: light.rx * geometry.canopy,
        ry: light.ry * geometry.canopy,
      });
    }
  }

  if (isTopCanopyLine) {
    for (var ciTop = 0; ciTop < BAOBAB_CANOPY_CLUSTERS.length; ciTop++) {
      var topCluster = BAOBAB_CANOPY_CLUSTERS[ciTop];
      includeRange(
        bounds,
        topCluster.x - topCluster.rx * geometry.canopy - topCanopyPad,
        topCluster.x + topCluster.rx * geometry.canopy + topCanopyPad
      );
    }
  }

  if (bounds.minX === null || bounds.maxX === null) return null;

  var wrapLeft = Math.round(frame.left + bounds.minX * frame.scale);
  var wrapRight = Math.round(frame.left + bounds.maxX * frame.scale);
  var wrapWidth = Math.max(8, wrapRight - wrapLeft);
  var extraGap = Math.max(0, tree.gap - 1);
  if (geometry.canopy > 0 && lineCenterSvgY < geometry.branchBaseY + 20) {
    extraGap = tree.gap + 1;
  }
  if (isTopCanopyLine) {
    extraGap = tree.gap + 5;
  }

  return {
    gap: extraGap,
    left: wrapLeft,
    width: wrapWidth,
  };
}

function getFoxWrapMetrics(y) {
  if (!foxSilhouette) return [];

  var lineTop = y;
  var lineBottom = y + LINE_HEIGHT;
  var foxTop = foxState.y;

  if (lineBottom <= foxTop || lineTop >= foxTop + FOX_SIZE) return [];

  var allRuns = [];
  var startY = Math.max(0, Math.floor(lineTop - foxTop));
  var endY = Math.min(FOX_SIZE - 1, Math.ceil(lineBottom - foxTop - 1));

  for (var sy = startY; sy <= endY; sy++) {
    var rowRuns = foxSilhouette[sy];
    for (var r = 0; r < rowRuns.length; r++) {
      allRuns.push(rowRuns[r]);
    }
  }

  if (allRuns.length === 0) return [];

  allRuns.sort(function(a, b) { return a.left - b.left; });

  var merged = [{ left: allRuns[0].left, right: allRuns[0].right }];
  for (var i = 1; i < allRuns.length; i++) {
    var last = merged[merged.length - 1];
    var curr = allRuns[i];
    if (curr.left <= last.right + 1) {
      last.right = Math.max(last.right, curr.right);
    } else {
      merged.push({ left: curr.left, right: curr.right });
    }
  }

  var regions = [];
  for (var m = 0; m < merged.length; m++) {
    regions.push({
      left: foxState.x + merged[m].left,
      width: merged[m].right - merged[m].left,
      gap: FOX_WRAP_GAP,
    });
  }

  return regions;
}

function getCombinedWrapMetrics(y, tree) {
  var regions = [];

  var treeWrap = getTreeWrapMetrics(y, tree);
  if (treeWrap) regions.push(treeWrap);

  var foxWraps = getFoxWrapMetrics(y);
  for (var fi = 0; fi < foxWraps.length; fi++) {
    regions.push(foxWraps[fi]);
  }

  if (regions.length === 0) return [];

  regions.sort(function(a, b) { return a.left - b.left; });

  var merged = [regions[0]];
  for (var i = 1; i < regions.length; i++) {
    var last = merged[merged.length - 1];
    var curr = regions[i];
    var lastRight = last.left + last.width;
    if (curr.left <= lastRight + Math.max(last.gap, curr.gap)) {
      var newRight = Math.max(lastRight, curr.left + curr.width);
      last.width = newRight - last.left;
      last.gap = Math.max(last.gap, curr.gap);
    } else {
      merged.push(curr);
    }
  }

  return merged;
}

function appendLineFragment(container, text, x, y, isFirstLineOverall) {
  if (!text) return false;

  var div = document.createElement('div');
  div.className = 'line';

  if (isFirstLineOverall) {
    var firstChar = text.charAt(0);
    var rest = text.substring(1);
    var dropCap = document.createElement('span');
    dropCap.className = 'drop-cap';
    dropCap.textContent = firstChar;
    div.appendChild(dropCap);
    div.appendChild(document.createTextNode(rest));
  } else {
    div.textContent = text;
  }

  div.style.left = x + 'px';
  div.style.top = y + 'px';
  container.appendChild(div);
  return true;
}

function renderPreparedParagraph(container, prepared, layoutState, tree) {
  var cursor = { segmentIndex: 0, graphemeIndex: 0 };

  while (true) {
    var y = layoutState.y;
    if (shouldSkipTreeTopLine(y, tree)) {
      layoutState.y += LINE_HEIGHT;
      continue;
    }

    var usedSplitLine = false;
    var wrapRegions = getCombinedWrapMetrics(y, tree);

    if (wrapRegions.length > 0) {
      var segments = [];
      var prevEnd = 0;

      for (var ri = 0; ri < wrapRegions.length; ri++) {
        var region = wrapRegions[ri];
        var segLeft = prevEnd;
        var segRight = region.left - region.gap;
        if (segRight - segLeft > 24) {
          segments.push({ left: segLeft, width: segRight - segLeft });
        }
        prevEnd = region.left + region.width + region.gap;
      }

      if (layoutState.textWidth - prevEnd > 24) {
        segments.push({ left: prevEnd, width: layoutState.textWidth - prevEnd });
      }

      for (var si = 0; si < segments.length; si++) {
        var seg = segments[si];
        var segStart = cloneCursor(cursor);
        var segRange = layoutNextLineRange(prepared, segStart, seg.width);
        if (segRange && !sameCursor(segStart, segRange.end)) {
          var segLine = materializeLineRange(prepared, segRange);
          usedSplitLine = appendLineFragment(
            container,
            segLine.text,
            seg.left,
            y,
            layoutState.isFirstLineOverall
          ) || usedSplitLine;
          cursor = cloneCursor(segRange.end);
          layoutState.isFirstLineOverall = false;
        }
      }
    }

    if (!usedSplitLine) {
      var fullStart = cloneCursor(cursor);
      var fullRange = layoutNextLineRange(prepared, fullStart, layoutState.textWidth);
      if (!fullRange || sameCursor(fullStart, fullRange.end)) break;
      var fullLine = materializeLineRange(prepared, fullRange);
      appendLineFragment(
        container,
        fullLine.text,
        0,
        y,
        layoutState.isFirstLineOverall
      );
      cursor = cloneCursor(fullRange.end);
      layoutState.isFirstLineOverall = false;
    }

    layoutState.y += LINE_HEIGHT;
  }
}

function createBaobab(tree) {
  var geometry = computeBaobabGeometry(tree);
  var barkMarks = '';
  var canopyMarkup = '';
  var highlightMarkup = '';
  var branchMarkup = '';

  for (var i = 0; i < geometry.barkOpacity * 48; i++) {
    var barkY = Math.round(geometry.topY + 34 + i * 8.3);
    if (barkY > 262) break;
    var barkW = i % 3 === 0 ? 9 : (i % 2 === 0 ? 6 : 4);
    var barkX = i % 2 === 0 ? 106 : 114;
    barkMarks += '<line x1="' + barkX + '" y1="' + barkY + '" x2="' + (barkX + barkW) + '" y2="' + barkY + '" stroke="#6f4328" stroke-width="1.7" stroke-linecap="round" opacity="' + geometry.barkOpacity + '"/>';
  }

  for (var bi = 0; bi < BAOBAB_BRANCH_SET.length; bi++) {
    var branch = BAOBAB_BRANCH_SET[bi];
    var ex = Math.round(lerp(110, branch.ex, geometry.branches));
    var ey = Math.round(lerp(
      geometry.branchBaseY + 8,
      branch.ey - geometry.crownLift - geometry.branchLift,
      geometry.branches
    ));
    var cx = Math.round(lerp(110, 110 + branch.cxOffset, geometry.branches));
    var cy = Math.round(lerp(
      geometry.branchBaseY + 8,
      geometry.branchBaseY + branch.cyOffset - geometry.crownLift - geometry.branchLift,
      geometry.branches
    ));
    branchMarkup += '<path d="M' + branch.sx + ' ' + (geometry.branchBaseY + branch.syOffset) + ' Q' + cx + ' ' + cy + ' ' + ex + ' ' + ey + '" stroke="#805033" stroke-width="' + geometry.branchStroke.toFixed(1) + '" stroke-linecap="round" fill="none" opacity="' + geometry.branchOpacity + '"/>';
  }

  for (var ci = 0; ci < BAOBAB_CANOPY_CLUSTERS.length; ci++) {
    var cluster = BAOBAB_CANOPY_CLUSTERS[ci];
    var scaledY = Math.round(lerp(
      geometry.branchBaseY + 14,
      geometry.canopyAnchorY + (cluster.y - BAOBAB_CANOPY_TOP_Y),
      geometry.canopy
    ));
    canopyMarkup += '<ellipse cx="' + cluster.x + '" cy="' + scaledY + '" rx="' + (cluster.rx * geometry.canopy).toFixed(1) + '" ry="' + (cluster.ry * geometry.canopy).toFixed(1) + '" fill="' + cluster.fill + '" opacity="' + geometry.clusterOpacity + '"/>';
  }

  for (var hi = 0; hi < BAOBAB_CANOPY_HIGHLIGHTS.length; hi++) {
    var light = BAOBAB_CANOPY_HIGHLIGHTS[hi];
    var scaledLightY = Math.round(lerp(
      geometry.branchBaseY + 14,
      geometry.canopyAnchorY + (light.y - BAOBAB_CANOPY_TOP_Y),
      geometry.canopy
    ));
    highlightMarkup += '<ellipse cx="' + light.x + '" cy="' + scaledLightY + '" rx="' + (light.rx * geometry.canopy).toFixed(1) + '" ry="' + (light.ry * geometry.canopy).toFixed(1) + '" fill="#77bc2b" opacity="' + geometry.clusterLightOpacity + '"/>';
  }

  var div = document.createElement('div');
  div.className = 'inline-baobab';
  div.style.left = tree.left + 'px';
  div.style.top = tree.top + 'px';
  div.style.width = tree.width + 'px';
  div.style.height = tree.height + 'px';
  div.innerHTML =
    '<svg viewBox="0 40 220 260" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="tree-trunk-gradient" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#8d573a"/>' +
          '<stop offset="100%" stop-color="#7d4a30"/>' +
        '</linearGradient>' +
        '<linearGradient id="tree-trunk-shadow" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#6f4328" stop-opacity="0"/>' +
          '<stop offset="100%" stop-color="#6d4329" stop-opacity="0.78"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<ellipse cx="110" cy="298" rx="' + Math.round(lerp(16, 44, geometry.progress)) + '" ry="' + Math.round(lerp(4, 8, geometry.progress)) + '" fill="#dcd1ba" opacity="0.24"/>' +
      '<path d="M102 284 Q94 294 86 291" class="tree-root" style="opacity:' + (0.08 + geometry.trunk * 0.42).toFixed(2) + '"/>' +
      '<path d="M118 284 Q126 294 134 291" class="tree-root" style="opacity:' + (0.08 + geometry.trunk * 0.42).toFixed(2) + '"/>' +
      '<circle cx="110" cy="281" r="' + Math.round(lerp(8, 4, geometry.progress)) + '" fill="#7c4d31" opacity="' + (1 - geometry.progress * 0.7).toFixed(2) + '"/>' +
      '<path d="M110 278 Q109 ' + Math.round(278 - 32 * geometry.sprout) + ' 110 ' + Math.round(278 - 60 * geometry.sprout) + '" fill="none" stroke="#52b357" stroke-width="' + (3 + geometry.sprout * 2.6).toFixed(1) + '" stroke-linecap="round" opacity="' + (geometry.sproutOpacity * 0.92).toFixed(2) + '"/>' +
      '<ellipse cx="' + Math.round(92 - 2 * geometry.sprout) + '" cy="' + Math.round(242 - 38 * geometry.sprout) + '" rx="' + Math.round(7 + geometry.sprout * 13) + '" ry="' + Math.round(3 + geometry.sprout * 5) + '" fill="#72c468" transform="rotate(-26 ' + Math.round(92 - 2 * geometry.sprout) + ' ' + Math.round(242 - 38 * geometry.sprout) + ')" opacity="' + (geometry.sproutOpacity * 0.94).toFixed(2) + '"/>' +
      '<ellipse cx="' + Math.round(126 + 2 * geometry.sprout) + '" cy="' + Math.round(236 - 40 * geometry.sprout) + '" rx="' + Math.round(6 + geometry.sprout * 12) + '" ry="' + Math.round(3 + geometry.sprout * 5) + '" fill="#8bd479" transform="rotate(24 ' + Math.round(126 + 2 * geometry.sprout) + ' ' + Math.round(236 - 40 * geometry.sprout) + ')" opacity="' + (geometry.sproutOpacity * 0.9).toFixed(2) + '"/>' +
      '<path d="M' + (110 - geometry.trunkBaseHalf).toFixed(1) + ' 285 C ' + (110 - geometry.trunkBaseHalf - 1).toFixed(1) + ' 250, ' + (110 - geometry.trunkTopHalf - 1).toFixed(1) + ' ' + Math.round(geometry.topY + 40) + ', ' + (110 - geometry.trunkTopHalf).toFixed(1) + ' ' + geometry.topY + ' L' + (110 + geometry.trunkTopHalf).toFixed(1) + ' ' + geometry.topY + ' C ' + (110 + geometry.trunkTopHalf + 1).toFixed(1) + ' ' + Math.round(geometry.topY + 40) + ', ' + (110 + geometry.trunkBaseHalf + 1).toFixed(1) + ' 250, ' + (110 + geometry.trunkBaseHalf).toFixed(1) + ' 285 Q110 291 ' + (110 - geometry.trunkBaseHalf).toFixed(1) + ' 285 Z" fill="url(#tree-trunk-gradient)" opacity="' + geometry.trunk.toFixed(2) + '"/>' +
      '<path d="M110 ' + geometry.topY + ' L' + (110 + geometry.trunkTopHalf).toFixed(1) + ' ' + geometry.topY + ' C ' + (110 + geometry.trunkTopHalf + 3).toFixed(1) + ' ' + Math.round(geometry.topY + 40) + ', ' + (110 + geometry.trunkBaseHalf + 4).toFixed(1) + ' 252, ' + (110 + geometry.trunkBaseHalf).toFixed(1) + ' 285 Q126 289 110 291 Z" fill="url(#tree-trunk-shadow)" opacity="' + (geometry.trunk * 0.8).toFixed(2) + '"/>' +
      barkMarks +
      branchMarkup +
      canopyMarkup +
      highlightMarkup +
      '<path d="M91 288 Q95 279 99 288" stroke="#4c8017" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="' + geometry.grassOpacity + '"/>' +
      '<path d="M97 288 Q101 276 105 288" stroke="#4c8017" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="' + geometry.grassOpacity + '"/>' +
      '<path d="M115 288 Q119 274 123 288" stroke="#4c8017" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="' + geometry.grassOpacity + '"/>' +
      '<path d="M121 288 Q125 279 129 288" stroke="#4c8017" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="' + geometry.grassOpacity + '"/>' +
      '<path d="M86 290 H134" stroke="#5a941e" stroke-width="3.4" stroke-linecap="round" opacity="' + geometry.grassOpacity + '"/>' +
    '</svg>';
  return div;
}

function createFox() {
  var div = document.createElement('div');
  div.className = 'fox-walker';
  var img = document.createElement('img');
  img.alt = '';
  img.draggable = false;
  img.onload = function() {
    buildFoxSilhouette();
    foxState.dirty = true;
  };
  img.src = FOX_IMG_SRC;
  div.appendChild(img);
  div.addEventListener('mousedown', onFoxDragStart);
  div.addEventListener('touchstart', onFoxDragStart, { passive: false });
  return div;
}

function initFox() {
  foxState.el = createFox();
  foxState.needsDefaultPosition = true;
  document.addEventListener('mousemove', onFoxDragMove);
  document.addEventListener('touchmove', onFoxDragMove, { passive: false });
  document.addEventListener('mouseup', onFoxDragEnd);
  document.addEventListener('touchend', onFoxDragEnd);
}

function renderStory(progress) {
  var scene = document.getElementById('story-scene');
  if (!scene) return;

  ensurePrepared();

  var textWidth = getTextWidth();
  var plainHeight = measurePlainTextHeight(textWidth);
  var tree = getTreeSpec(progress, textWidth, plainHeight);

  scene.innerHTML = '';

  var container = document.createElement('div');
  container.className = 'text-container';
  container.style.width = textWidth + 'px';
  scene.appendChild(container);

  var layoutState = {
    isFirstLineOverall: true,
    textWidth: textWidth,
    y: 0,
  };

  for (var pi = 0; pi < state.prepared.length; pi++) {
    if (pi > 0) layoutState.y += PARAGRAPH_GAP;
    renderPreparedParagraph(container, state.prepared[pi], layoutState, tree);
  }

  container.appendChild(createBaobab(tree));

  var contentHeight = Math.max(
    layoutState.y + 12,
    tree.bottom + 14
  );
  container.style.height = contentHeight + 'px';
  foxState.contentHeight = contentHeight;

  if (foxState.needsDefaultPosition) {
    foxState.x = textWidth - FOX_SIZE - 10;
    foxState.y = contentHeight - FOX_SIZE - 20;
    foxState.needsDefaultPosition = false;
  }

  if (foxState.el) {
    container.appendChild(foxState.el);
    updateFoxPosition();
  }
}

function tick(now) {
  if (state.startedAt === 0) state.startedAt = now;

  var elapsed = now - state.startedAt;
  var cycle = (elapsed % GROWTH_CYCLE_MS) / GROWTH_CYCLE_MS;
  var progress = mapGrowthProgress(cycle);
  var bucket = Math.round(progress * (GROWTH_CYCLE_MS / FRAME_INTERVAL_MS));
  var width = getTextWidth();

  var needsRender = bucket !== state.lastBucket || Math.abs(width - state.lastWidth) > 3;

  if (foxState.dirty) {
    needsRender = true;
    foxState.dirty = false;
  }

  if (needsRender) {
    renderStory(progress);
    state.lastBucket = bucket;
    state.lastWidth = width;
  }

  window.requestAnimationFrame(tick);
}

function init() {
  initFox();
  renderStory(0);
  window.requestAnimationFrame(tick);
}

Promise.race([
  document.fonts.ready,
  new Promise(function(resolve) { setTimeout(resolve, 3000); })
]).then(init);
