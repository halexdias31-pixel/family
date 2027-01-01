// @lazy (loaded with js/lego-check.js when a LEGO check card is first drawn)
// LEGO PIECES FROM A PHOTO, IN THE SITE'S OWN CODE (LEGO check, owner 25 Dec: no outside or AI service). Classical vision only:
//   1. the sheet: the border's median colour; a pixel is a piece where it differs from the sheet in CIELAB (perceptual) space;
//   2. pieces: connected regions (one layer, mostly apart), small specks dropped;
//   3. each piece's measures, all in millimetres from the known scale: its length and width along its own axes, its fill, its holes,
//      and a small picture of its mask and shading in its own frame (studs, tubes and holes show there);
//   4. its colour: the median CIELAB of its inner, lit pixels, nearest of the palette (every Rebrickable colour, trans ones as seen on white);
//   5. its part: the nearest of the reference pieces (measures of known parts, made the same way), size first, then the small picture.
// Pure functions over an RGB(A) pixel array, the same in the page and in node (tools/lego-accuracy.js measures it).
const LEGO_RECOG_ = { roundRef: 0.9, roundRefSrc: 'a reference as wide as it is long, within a tenth: a wheel, a tyre, a gear seen face on', slantMin: 0.5, slantMinSrc: 'cos 60 degrees: a part tipped further is seen edge on, another view', splitDarkL: 40,  splitDarkFloor: 0.5, splitDarkLSrc: 'L* of a dark grey piece', splitDarkFloorSrc: 'half the step at the darkest', splitDarkSrc: 'asked in the scale from pieces alone; whole local builds of the site (1 Jan), 42218 typed: pile 44.8 -> 52.6%, six non-LEGO photos 15.5 -> 14.7%', joinDE: 5, joinMm2: 900, joinMm2Src: 'mm2: a 1 x 11 beam is about 92 x 7.4 mm, with room for its ring', joinDESrc: 'Lab distance between touching parts of a cut taken as one piece (owner photos of 42218, 31 Dec)', bhWid: [5, 10], bhWidSrc: 'mm: a beam is 7.4 wide, its ring and a pixel or two more', bhStrip: 1.5, bhStripSrc: 'mm either side of the middle line: inside a 4.8 mm hole', bhStep: 0.5, bhStepSrc: 'mm between samples along the beam', bhBase: 0.75, bhBaseSrc: 'the plastic\'s lightness along the line: above its middle, as the holes pull it down', bhDip: 12, bhDipSrc: 'CIELAB lightness a hole dips under the plastic (as K.blobStep)', holeLight: true, holePiece: 0.25, holePieceSrc: 'the piece\'s own lightness: its darker quarter (blurred holes and the ring pull the middle toward the surface)', holeLightSrc: 'holes counted where the surface shows, however blurred (measure)', colourPrior: 12, colourPriorSrc: 'CIELAB units added per e-fold fewer parts made in a colour than in the commonest (tuned on 23 hand-labelled pieces in the owner photos of 42218, 31 Dec)', hmOn: true, hmOnSrc: 'holes left out of the colour-edge cut (segment)', hmDark: 30, hmDarkSrc: 'CIELAB lightness a hole\'s shadow sits under the piece round it (20 cut the rendered side-light piles less, tools/lego-pile.js --side seed 3)', hmMm2: 30, hmMm2Src: 'a Technic hole is 4.8 mm across (18 mm2), a little more with its shadow', wsOn: true, wsOnSrc: 'under the tint floor, pieces touching also cut at their necks (segment)', wsMm: 1.8, wsMmSrc: 'a neck narrower than 3.6 mm is where two pieces touch: a pin is 4.8 mm across, a beam 7.4', wsMinMm2: 100, wsMinMm2Src: 'a region under about two pins may be one piece', wsCoreMm2: 4, wsCoreMm2Src: 'a core under 2 x 2 mm is a bulge, not a piece', cfOn: true, cfOnSrc: 'a tinted floor found by its tint cell by cell (tintFloor)', cfNear: 0.025, cfNearSrc: 'chromaticity (r and b shares, linear light) within which a pixel is the floor\'s tint: cardboard 0.52/0.15 against black and grey plastic near 0.33/0.33', cfFar: 1.4, cfAnd: true, cfPost: true, cfPostSrc: 'the tint floor taken out after the cut', cfAndSrc: 'the tint floor only takes away (a pixel the surface test calls a piece but the floor\'s tint and light near it say is floor): rendered piles (tools/lego-pile.js) lost black pieces into their shadows when it decided alone', cfWide: 0.06, cfWideSrc: 'the floor\'s tint as it drifts from window light to lamp light', cfFarSrc: 'a piece is past 1.4 times that', cfRatio: [0.55, 1.6], cfRatioSrc: 'brightness against the floor near it: under 0.55 is a dark piece (a soft shadow keeps over half the light), over 1.6 a light one', cfCellMm: 10, cfCellMmSrc: 'cells about a piece across, so the box\'s shade toward its walls is followed', cfShare: 0.15, cfShareSrc: 'a cell with fewer floor-tinted samples borrows from its neighbours', cfHigh: 0.6, cfHighSrc: 'the floor\'s brightness in a cell: over its middle, as shadows pull it down', splitPieces: 0.001, splitPiecesSrc: 'once the scale is known (opt.pieces: the pieces measured, never the scale found), a region over this share of the photo is cut at its colour edges too: same-colour pieces touching in a pile (tools/lego-pile.js --real: pile 190 -> 229 pieces found whole)', blobHoles: true, blobHolesSrc: 'holes also found as spots inside pieces (holeBlobs)', blobMm: [4, 7], blobMmSrc: 'a Technic hole is 4.8 mm across, in a beam 7.4 mm wide: the spot and the ring of plastic round it', blobGrid: 0.5, blobGridSrc: 'mm between spots tried', blobRing: 0.8, blobRingSrc: 'share of the ring that must be the piece', blobLong: 2, blobLongSrc: 'a beam is at least twice as long as wide (a 2-hole beam is 16 x 7.4 mm)', blobAxis: 0.2, blobAxisSrc: 'a beam hole lies on its axis: within a fifth of the width', blobLocal: true, blobLocalSrc: 'each spot tested against its own beam, not the region (holeBlobs)', blobPitch: 0.15, blobPitchSrc: 'a hole row is 8 mm apart within 15%', blobSide: 3, blobSideSrc: 'mm out from a hole across its row: inside a 7.4 mm beam, past a 4.8 mm hole', blobStep: 12, blobStepSrc: 'CIELAB lightness by which a hole stands apart from the plastic round it', coreHoles: false, coreHolesSrc: 'holes looked for before the ring is grown back (enclosed)', carveCrumbMm: 2, carveCrumbMmSrc: 'what is left beside a carved beam narrower than this is its edge (a hole spot found a pixel off), not a piece', carve: true, carveSrc: 'beams carved out of clumps along their hole rows (carveBeams)', studMm: 8, studMmSrc: 'LEGO stud and Technic hole pitch', beamMm: 7.4, beamMmSrc: 'a Technic beam is 7.4 mm wide (8 mm pitch less the gap)', carvePitch: 0.2, carvePitchSrc: 'a hole row whose pitch is within a fifth of 8 mm at the scale in use is a beam', bgCells: 8, bgRamp: 2, bgRampSrc: 'the light is leveled only when the sheet cells differ by this many times the threshold: a real fall-off of light, not a pieces shadow', bgHigh: 0.75, bgHighSrc: 'a cell is read at this share up its sheet lightness, above the shadows that pieces cast in it', bgShare: 0.5, bgShareSrc: 'a cell under this share sheet is mostly pieces and their shadows, and borrows its neighbours lightness instead', bgCellsSrc: 'the sheet lightness is read in this many cells across the photo: a light falling off across a sheet changes little inside one cell, and a cell is still several pieces wide', edgeRight: 0.02, edgeRightSrc: 'corners within this share of the long side of the sheet are right: about 6 mm on A4, under a stud', boxShare: 0.5, boxShareSrc: 'the recommended box is photographed filling the frame: walls spanning less than half the photo each way are not the box (rendered sheet scenes, 28 Dec: a 209 x 376 px patch of a 1600 x 1400 photo was read as the box, scale three times too coarse)', edgeNear: 1.5, edgeNearSrc: 'a boundary pixel within this of a line (at K.edgeSide) is on it: the boundary steps a pixel either way', edgePair: 15, edgePairSrc: 'two boundary pixels at least this far apart (at K.edgeSide) to draw a line through, so a line is not two neighbours', lcgA: 16807, lcgASrc: 'the Park-Miller minimal standard generator, so the line fits come out the same each time', lcgM: 2147483647, lcgMSrc: 'as lcgASrc (2^31 - 1)', edgeSide: 500, edgeSideSrc: 'the photo worked at about 500 px for the sheet edges: a sheet edge is many pixels long at that size, a stud is not', edgeStep: 8, edgeStepSrc: 'the largest colour step between neighbours while growing the sheet: light falling off across paper passes, a fold or a wall edge does not (sheet-in-box scenes, tune half, 28 Dec)', edgeGrey: 20, edgeGreySrc: 'the whitest patch to grow from is near grey (channels within this of each other), so a yellow brick is not the paper', edgeOutside: 0.02, edgeOutsideSrc: 'the share of the grown sheet left outside the four edges found: at most the largest seen when the sheet was right on the tune half (0.020), with the sides held to K.edgeSides as well', edgeSides: 0.72, edgeSidesSrc: 'each of the four sides must be traced by the paper boundary along this share of its length: a quad laid across a pile runs where no paper edge is (rendered photos, 28 Dec, seeds 1-50: the wrong quads 0.71 or less once the outside share no longer told them; set just above them; seeds 101-150, 150 photos, held out: 0 wrong, 49 of 90 right kept)', edgeMinIn: 40, edgeMinInSrc: 'boundary pixels on a line before it is a side (at K.edgeSide): a sheet side is hundreds, a brick edge on the boundary tens', edgeParallel: 0.3, edgeParallelSrc: 'two sides closer to parallel than this (the sine between them) meet too far off to make a corner', edgeOpposite: 0.8, edgeOppositeSrc: 'opposite sides of a sheet seen at an angle stay within about 35 degrees of parallel', edgeAspect: 0.3, edgeAspectSrc: 'the ratio of the sides within this of that of A4, the camera angle allowed for (as the scenes tilt)', edgeTries: 1500, edgeTriesSrc: 'random pairs tried for each straight line (RANSAC): enough to find a side that holds a few percent of the boundary', boxClear: 12, boxClearSrc: 'CIE76 between the table seen inside the clear walls and round the photo: tools/lego-pile.js piles 1-6 (29 Dec), a cardboard box on a blanket, 22 or more; a clear box on one table (tools/checks/lego-progress.js) about 0; about five just-noticeable steps, well under the cardboard (only a clear box photographed is a ruler)', boxRing: 0.03, boxRingSrc: 'the ring 3% in from the walls: past their edge, before the pieces', boxAspectTol: 0.25, sheetEdgeCorners: 1, sheetEdgeCornersSrc: 'one corner on the photo edge may be the sheet just touching it; two or more and the sheet is cut off or has run into a pale wall (owner photo, 28 Dec: three)', boxAspectTolSrc: 'the box seen at an angle stretches one side by up to a quarter; a cardboard box or the pile itself filling the photo is far off (owner photo, 28 Dec: 1.12 against 1.6)', strayGap: 0.5, strayGapSrc: 'tuned on the tune half, 20 sets 1 short with 5 strays (tools/lego-accuracy.js --strays 5): off, strays hid 7 in 10 missing pieces; 0.5, 1 in 10; 0.3 lost real pieces of complete sets', settleCands: 5, settleCandsSrc: 'the look-alikes settle may move a piece to: its nearest parts of the set (tuned on the tune half)', settleGap: 0.5, settleGapSrc: 'tuned on the tune half (tools/lego-accuracy.js --split tune): the largest gap that only moved look-alikes', squareEig: 1.5, squareTurn: 0.0175, squareTurnSrc: 'about one degree in radians: a 16 mm square at 0.3 mm a pixel is off by under a pixel at half a degree', squareEigSrc: 'a 2x1 footprint has moments 4:1 and a 3x2 2.25:1, so under 1.5 is a square or round piece (1:1) blurred or with a notch', flatEdgeMm: 6, flatEdgeMmSrc: 'a corner read a few pixels off (about 1-2 mm at 0.3 mm a pixel) shows table along the edge; 6 mm clears it, and pieces lie well inside the sheet', byte: 255, byteSrc: '8-bit channels', srgbKnee: 0.04045, srgbLinear: 12.92, srgbOff: 0.055, srgbGamma: 2.4, srgbKneeSrc: 'IEC 61966-2-1 (sRGB)', srgbLinearSrc: 'IEC 61966-2-1 (sRGB)', srgbOffSrc: 'IEC 61966-2-1 (sRGB)', srgbGammaSrc: 'IEC 61966-2-1 (sRGB)', rgbX: [0.4124, 0.3576, 0.1805], rgbY: [0.2126, 0.7152, 0.0722], rgbZ: [0.0193, 0.1192, 0.9505], white: [0.95047, 1, 1.08883], labKnee: 0.008856, labSlope: 7.787, labKneeSrc: 'CIE 1976 L*a*b* (CIE 15)', labSlopeSrc: 'CIE 1976 L*a*b* (CIE 15)', labL: [116, 16], labA: 500, labB: 200, labASrc: 'CIE 1976 L*a*b*', labBSrc: 'CIE 1976 L*a*b*', sheetDelta: 3.5, surfaceK: 3, surfaceShare: 0.1, surfaceShareSrc: 'a surface colour is a tenth of its samples or more (a pattern’s ink), less is a speck', surfaceQ: 0.8, surfaceQSrc: 'tools/lego-accuracy.js --surface counter, 26 Dec: speckles are 14% of a granite’s samples, so its spread is read below them', surfaceMargin: 1.2, surfaceMarginSrc: 'tools/lego-accuracy.js --surface, 26 Dec: a fifth above the surface’s own spread', surfaceGain: 0.7, surfaceGainSrc: 'tools/lego-accuracy.js --surface bedsheet, 26 Dec: one more colour kept only if it cuts the spread by 30%', dimFloor: 0.38, dimFloorSrc: 'tools/lego-accuracy.js --surface dim (0.45 of the light) and counter (a grey near 0.34), 26 Dec: between them', dimTop: 0.9, dimTopSrc: 'a sheet in full light reads above 0.9 of white (tools/lego-render.js)', greyShare: 0.08, greyShareSrc: 'a light-grey surface: its channels within 8% of each other', shadowL: 0.85, shadowLSrc: 'tools/lego-render.js occlusion darkens the sheet by at most 0.35 of its light, L* (a cube root) by about 15%', ringShare: 1, ringMm: 1.3, ringMmSrc: 'tools/lego-accuracy.js, 26 Dec: a 2 x 4 brick measures 6761 px on the white sheet (ring and all) and 5257 on wood without it; 1.3 mm grown back matches', mmPerPx: 0.32, mmPerPxSrc: 'tools/lego-render.js DEFAULTS: 1 LDU = 0.4 mm at scale 1.25', minPx: 40, grid: 20, shadeSpan: 2, shadeFloor: 3, coreLeft: 0.2, coreMin: 6, lit: [0.8, 0.88, 0.95, 1], transSheet: 0.45, lightnessWeight: 0.6, sizeGate: [0.25, 0.3], weights: { len: 2, wid: 2, fill: 1.5, holes: 0.5, pic: 2 }, colourPerShape: 12, rareColour: 0.05, hex: 16, hexSrc: 'base 16', bin: 0.15, binSrc: 'half the size gate (0.25-0.3): a piece needs its own bin and its neighbours only', levels: 15, levelsSrc: '4 bits a value: 2^4 - 1', sizeDp: 100, shadeWeight: 0.5, nibble: 4, sextet: 6, wallShare: 0.6, rub9: [335, 210], rub9Src: 'Really Useful Box 9 L clear (9C): internal 335 x 210 x 140 mm, external 395 x 255 x 155 (Cromwell, Viking listings)', rub9Out: [395, 255], rub9OutSrc: 'as rub9Src: the external size, the rim seen from above', a4: [297, 210], a4Src: 'ISO 216 A4', wallShareSrc: 'a wall runs most of the box side; pieces in one row cover far less', scaleRange: [0.05, 1.6], scaleRangeSrc: 'a phone photo of a table top: 0.05 mm a pixel (a 12 MP close-up of a hand span) to 1.6 (a whole 1 m table in 640 px)', scaleFine: 8, scaleFineSrc: 'the coarse step (half a bin) refined eighths: under 1% a step', splitShare: 0.03, splitShareSrc: 'a region over 3% of the photo is a pile, not a piece: the largest piece in the rendered scenes (a long plate at 1.4 times the zoom, tools/lego-accuracy.js) is under 2%', splitEdge: 2, splitEdgeSrc: 'pixels two apart each way across an edge: past the anti-aliased pixel between two pieces', splitStep: 20, splitStepSrc: 'tools/lego-pile.js piles 1-3 (29 Dec): 15 split pieces (27%), 40 left them merged (71%), 20 the most separate (64%); held out 4-8: 56%', stud: 8, studSrc: 'LEGO: one stud is 8 mm, studs and Technic holes alike', holeBlur: 1, holeBlurSrc: 'tools/lego-pile.js --kind technic --real piles 1-6 (29 Dec): holes found on 2 of 6 as taken, 5 of 6 softened once, 5 of 6 twice', holeIn: 0.5, holeInSrc: 'a hole is ringed by its piece: half its ring the surface or more is a dot printed on it (tools/checks/lego-holes.js; the hard sheet scenes, 29 Dec, read dots as holes without it)', seeMax: 4000, seeMaxSrc: 'a hole seen through is a small patch: 4.8 mm across at the finest scale (K.scaleRange 0.05 mm a pixel) is about 7,000 px, a beam close up; past 4,000 it is the floor between pieces', holeSame: 3, holeSameSrc: 'two holes found within 3 px of each other each way are one: holes are 6 px apart or more (K.holeMinGap)', seeMin: 12, seeMinSrc: 'a dozen pixels at least: smaller is grain', seeRound: 0.3, seeRoundSrc: 'a hole seen through filled 0.59-0.74 of its box on the owner photos (30 Dec: JPEG and the surface colour test fray its edge); with 0.15 none of their beams was found, with 0.3 three on the cardboard-floor photo', holeRound: 0.15, holeRoundSrc: 'a round blob fills pi/4 (0.79) of its box; within 0.15 of that (a hole seen a little aslant, or cut by the pixel grid)', holeMinGap: 6, holeMinGapSrc: 'holes under 6 px apart are too small to tell from the grain (8 mm over the largest scale K.scaleRange is 5 px)', holeRow: 3, holeRowSrc: 'three holes in a row: two spacings to check against each other', holeAlike: 2, holeAlikeSrc: 'holes within twice each other in area, and no more than twice as long as wide (a hole half hidden by a neighbour is left out)', holeEven: 0.15, holeEvenSrc: 'the next hole within 15% of a spacing of where the row puts it: holes found on rendered beams lay 1-4 px from true at 25 px spacing (tools/lego-pile.js --kind technic, 29 Dec)', holeWide: 0.6, holeWideSrc: 'a Technic hole is 4.8 mm across, 0.6 of the 8 mm spacing', holeWideTol: 0.4, holeWideTolSrc: 'a hole seen through its shadow reads smaller than 4.8 mm: spacings from 0.67 to 1.5 times its width over K.holeWide are tried', holeVotes: 3, holeVotesSrc: 'three rows agreeing: with two, two of 36 sheet scenes (tools/lego-scene.js make, hard ones) gave a scale 2 times out (29 Dec); with three, none of 120', holeAgree: 0.1, holeAgreeSrc: 'beams within 10% of the middle one agree', holeShare: 0.6, holeShareSrc: 'most rows agreeing: a row of half holes (each hole cut in two by its rim) votes twice the scale, and is outvoted', floorMixed: 6, floorMixedSrc: 'the border surface spread (CIE76) that says it is several things: rendered scenes, every surface (tools/lego-accuracy.js, seed 101, 29 Dec), where the floor would have been taken the spread was 1.6 at most; the owner photos of a box on a blanket 21 to 40; between them on a log scale', floorBorder: 0.5, floorBorderSrc: 'the border is the surface when at least half of it is the floor colour (pieces are placed away from the edge)', floorStep: 4, floorStepSrc: 'owner photos, 29 Dec (500 px): at 3 the box floor broke at its folds in light, at 5 it ran into the box walls; 4 between', floorShare: 0.03, floorShareSrc: 'the box floor in the owner photo with the sheet beside it is about 4% of the photo at its smallest pieces-free part', floorPiece: [0.0002, 0.02], floorPieceSrc: 'a piece-sized region: from a 1 x 1 at 0.5 mm a pixel to a tyre close up', floorHull: true, floorHullSrc: 'a piece lies on the floor, so only what is inside the floor outline (convex hull) is looked at: owner photo 68470323 (30 Dec), the box walls and blanket joined every dark piece into one region',  tintShadow: true, tintShadowSrc: 'a shadow keeps the surface tint (segment)', tintMin: 0.1, tintMinSrc: 'cardboard sits about 0.25 from neutral in channel shares, grey and white surfaces under 0.05; on those a black piece and a shadow look alike, so nothing is taken', tintNear: 0.1, tintNearSrc: 'tools/lego-pile.js --side, technic, seeds 1-4 (30 Dec): 0.05 left phone noise in deep shadow as pieces; 0.1 found 10.9% separate against 7.6%', tintDark: 0.002, tintDarkSrc: 'a shadow keeps at least 0.2% of the surface light (the owner photo: about 2-4% in the deepest); darker is black plastic or a hole', castDirs: 16, castSample: 5, castSampleSrc: 'every fifth pixel votes for the light direction: thousands of votes on a photo', castDirsSrc: 'the light found to within 11 degrees: along a 30 mm shadow about 6 mm, under a stud', castMm: 30, castMmSrc: 'the longest shadow: a 24 mm tall piece under a light 40 degrees up (owner photo 68470323, the tyres); tools/lego-pile.js --side seeds 1-4, 15 mm 7.6% separate, 30 mm 10.9%', frameMm: [100, 1000], frameMmSrc: 'a phone photo of LEGO pieces spans from about a hand (100 mm, a few pieces close up) to a metre (a table top) along its long side', scaleFrag: true, scaleFragSrc: 'fragments left out of the scale from the pieces (scaleFromPieces)', scalePieceMm2: 25, scalePieceMm2Src: 'as js/lego-check.js K.pieceMm2: under half the smallest piece seen from above is a fragment', scaleMin: 3, scaleMinSrc: 'tools/lego-accuracy.js --scale pieces, 26 Dec: three pieces or more found the scale within 1.2% every time; a lone piece left over was 17-48% out, so under three there is no scale (the photo asks again)' };
(function (root) {
  'use strict';
  var K = LEGO_RECOG_;
  // the plain part of a printed one (js/lego-data.js, loaded before this file in the page)
  var plainOf = (typeof module === 'object' && module.exports) ? require('./lego-data.js').plainOf : function (p) { return root.LegoData.plainOf(p); };
  function srgb2lin(c) { c /= K.byte; return c <= K.srgbKnee ? c / K.srgbLinear : Math.pow((c + K.srgbOff) / (1 + K.srgbOff), K.srgbGamma); }
  var LIN = []; for (var i = 0; i <= K.byte; i++) LIN[i] = srgb2lin(i);
  function lab(r, g, b) {
    var R = LIN[r], G = LIN[g], B = LIN[b];
    var row = function (m) { return R * m[0] + G * m[1] + B * m[2]; }, x = row(K.rgbX) / K.white[0], y = row(K.rgbY) / K.white[1], z = row(K.rgbZ) / K.white[2];
    var f = function (t) { return t > K.labKnee ? Math.cbrt(t) : K.labSlope * t + K.labL[1] / K.labL[0]; };
    var fx = f(x), fy = f(y), fz = f(z);
    return [K.labL[0] * fy - K.labL[1], K.labA * (fx - fy), K.labB * (fy - fz)];
  }
  // A CUT REGION'S PIXELS BY PART (1 Jan, owner photos of 42218: a Map looked up for every pixel was the cut's cost): one Int32Array the
  // size of the picture, kept between regions and cleared of the last region's pixels only; get/set as a Map's (unset: undefined), each
  // lookup counted (pixelParts.lookups) so a check can bound the cut's work
  var PART_ = null, PART_PIX = [];
  function pixelParts(n, pix) { if (!PART_ || PART_.length !== n) { PART_ = new Int32Array(n).fill(-2); PART_PIX = []; }
    for (var i = 0; i < PART_PIX.length; i++) PART_[PART_PIX[i]] = -2; PART_PIX = pix; var A = PART_;
    return { get: function (p) { pixelParts.lookups++; var v = A[p]; return v === -2 ? undefined : v; }, set: function (p, v) { A[p] = v; } }; }
  pixelParts.lookups = 0;
  function median(a) { if (!a.length) return 0; return kth(Float64Array.from(a), a.length >> 1); }
  // the k-th smallest (as a sort would put it) without sorting all: Hoare's select
  function kth(s, k) { var lo = 0, hi = s.length - 1; while (lo < hi) { var x = s[(lo + hi) >> 1], i = lo, j = hi;
      while (i <= j) { while (s[i] < x) i++; while (s[j] > x) j--; if (i <= j) { var t = s[i]; s[i] = s[j]; s[j] = t; i++; j--; } }
      if (k <= j) hi = j; else if (k >= i) lo = i; else return s[k]; } return s[k]; }
  function pct(a, p) { if (!a.length) return 0; var s = Float64Array.from(a).sort(); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }

  function near(cs, l, a, b) { var m = Infinity; for (var k = 0; k < cs.length; k++) { var dl = l - cs[k][0], da = a - cs[k][1], db = b - cs[k][2], v = Math.sqrt(dl * dl + da * da + db * db); if (v < m) m = v; } return m; }
  // the surface: k-means (k = 1..K.surfaceK, each centre holding at least K.surfaceShare of the samples); the k kept is the first whose spread
  // (the K.surfaceQ quantile of each sample's distance to its nearest centre, times K.surfaceMargin) is not much bettered by one more centre
  function surface(S) {
    var med = [0, 1, 2].map(function (k) { return median(S.map(function (q) { return q[k]; })); }), best = null;
    for (var k = 1; k <= K.surfaceK; k++) {
      var c = [med]; while (c.length < k) { var far = null, fd = -1; S.forEach(function (q) { var v = near(c, q[0], q[1], q[2]); if (v > fd) { fd = v; far = q; } }); c.push(far.slice()); }
      for (var it = 0; it < 8; it++) { var acc = c.map(function () { return [[], [], []]; });
        S.forEach(function (q) { var bi = 0, bd = Infinity; c.forEach(function (cc, ci) { var v = near([cc], q[0], q[1], q[2]); if (v < bd) { bd = v; bi = ci; } }); acc[bi][0].push(q[0]); acc[bi][1].push(q[1]); acc[bi][2].push(q[2]); });
        c = acc.map(function (a, ci) { return a[0].length ? [median(a[0]), median(a[1]), median(a[2])] : c[ci]; }); var n = acc.map(function (a) { return a[0].length; }); }
      if (k > 1 && Math.min.apply(null, n) < S.length * K.surfaceShare) break;
      var dd = S.map(function (q) { return near(c, q[0], q[1], q[2]); }).sort(function (p, q) { return p - q; }), sp = dd[Math.floor(dd.length * K.surfaceQ)] * K.surfaceMargin;
      if (best && sp > best.spread * K.surfaceGain) break;
      var order = n.map(function (v, i) { return i; }).sort(function (p, q) { return n[q] - n[p]; });
      best = { c: order.map(function (i) { return c[i]; }), spread: sp };
      if (sp <= K.sheetDelta) break;                                                       // as even as a sheet: one colour is enough
    }
    return best;
  }
  function shade(cs, l, a, b, T) { for (var k = 0; k < cs.length; k++) { var da = a - cs[k][1], db = b - cs[k][2]; if (l < cs[k][0] && l >= cs[k][0] * K.shadowL && Math.sqrt(da * da + db * db) <= T) return true; } return false; }
  // a patch of shade is a shadow when the pieces it touches outweigh it (a ring round a piece); else it is a piece seen by its shading
  // (white on white, trans-clear), with the bits of edge it touches
  function unshadow(fg, sh, w, h) {
    var lab = new Int32Array(w * h).fill(-1), size = [], st = [], i, p, px, py, dx, dy, qx, qy, q;
    for (i = 0; i < w * h; i++) { if (!fg[i] || lab[i] >= 0) continue; var id = size.length, n = 0; st.push(i); lab[i] = id;
      while (st.length) { p = st.pop(); n++; px = p % w; py = (p - px) / w;
        for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) { qx = px + dx; qy = py + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue; q = qy * w + qx; if (fg[q] && lab[q] < 0) { lab[q] = id; st.push(q); } } }
      size.push(n); }
    var seen = new Uint8Array(w * h), comp, kept = [], widths = [];
    for (i = 0; i < w * h; i++) { if (!sh[i] || seen[i]) continue; var touched = {}, tsum = 0, inner = 0; comp = []; st.push(i); seen[i] = 1;
      while (st.length) { p = st.pop(); px = p % w; py = (p - px) / w; comp.push(p); var by = false;
        for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) { qx = px + dx; qy = py + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue; q = qy * w + qx;
          if (fg[q]) { by = true; if (!touched[lab[q]]) { touched[lab[q]] = 1; tsum += size[lab[q]]; } } else if (sh[q] && !seen[q]) { seen[q] = 1; st.push(q); } }
        if (by) inner++; }
      if (comp.length > tsum * K.ringShare) kept.push(comp); else if (inner) widths.push(comp.length / inner); }
    // the shadow's own width, from this photo's rings (area over inner edge): a piece seen by its shading loses that much of its outside,
    // so it measures as a coloured piece does, without its shadow
    var rw = widths.length ? Math.round(median(widths)) : 0, mk = new Uint8Array(w * h);
    kept.forEach(function (c) { c.forEach(function (q) { fg[q] = 1; mk[q] = 1; }); });
    for (var it = 0; it < rw; it++) { var off = [];
      for (i = 0; i < w * h; i++) if (mk[i]) { px = i % w; py = (i - px) / w; var edge = px === 0 || py === 0 || px === w - 1 || py === h - 1 || !fg[i - 1] || !fg[i + 1] || !fg[i - w] || !fg[i + w]; if (edge) off.push(i); }
      off.forEach(function (q) { fg[q] = 0; mk[q] = 0; }); }
  }
  function grow(m, w, h, r, within) {
    for (var it = 0; it < r; it++) { var o = m.slice(), diag = it % 2 === 1;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var i = y * w + x; if (m[i]) continue;
        var on = (x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y > 0 && m[i - w]) || (y < h - 1 && m[i + w]) ||
          (diag && ((x > 0 && y > 0 && m[i - w - 1]) || (x < w - 1 && y > 0 && m[i - w + 1]) || (x > 0 && y < h - 1 && m[i + w - 1]) || (x < w - 1 && y < h - 1 && m[i + w + 1])));
        if (on && (!within || within[i])) o[i] = 1; }
      m = o; }
    return m;
  }
  function specks(m, w, h, n) {
    var seen = new Uint8Array(w * h), st = [], comp;
    for (var i = 0; i < w * h; i++) { if (!m[i] || seen[i]) continue; comp = []; st.push(i); seen[i] = 1;
      while (st.length) { var p = st.pop(), px = p % w, py = (p - px) / w; comp.push(p);
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue; var q = qy * w + qx; if (m[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
      if (comp.length < n) comp.forEach(function (q) { m[q] = 0; }); }
    return m;
  }
  function open1(m, w, h) {
    var e = new Uint8Array(w * h), o = new Uint8Array(w * h), x, y, dx, dy, ok;
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { ok = 1; for (dy = -1; dy <= 1 && ok; dy++) for (dx = -1; dx <= 1; dx++) if (!m[(y + dy) * w + x + dx]) { ok = 0; break; } e[y * w + x] = ok; }
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) if (e[y * w + x]) for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) o[(y + dy) * w + x + dx] = 1;
    return o;
  }
  // 1-2. THE PIECES' REGIONS. img: {w, h, data, ch (3 or 4)}. Returns [{pix: [indices], x0, y0, x1, y1}].
  function level(L, A, B, edge, c0, w, h, T) {
    var n = K.bgCells, cw = Math.ceil(w / n), chh = Math.ceil(h / n), bins = [], i, k;
    for (i = 0; i < n * n; i++) bins.push([]);
    edge.forEach(function (j) { var da = A[j] - c0[1], db = B[j] - c0[2]; var b = bins[Math.floor((j / w | 0) / chh) * n + Math.floor((j % w) / cw)]; b.all = (b.all || 0) + 1; if (da * da + db * db > T * T) return; b.push(L[j]); });
    var m = bins.map(function (b) { if (!b.length || b.length < (b.all || 0) * K.bgShare) return null; var t = b.slice().sort(function (p, q) { return p - q; }); return t[Math.floor((t.length - 1) * K.bgHigh)]; });
    for (var pass = 0; pass < n && m.some(function (v) { return v == null; }); pass++) m = m.map(function (v, q) { if (v != null) return v; var s = 0, c = 0, qx = q % n, qy = (q - qx) / n;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { var x = qx + o[0], y = qy + o[1]; if (x >= 0 && y >= 0 && x < n && y < n && m[y * n + x] != null) { s += m[y * n + x]; c++; } }); return c ? s / c : null; });
    // A FALL-OFF OF LIGHT IS SMOOTH: the cells are fitted by a plane, and a cell off it by more than the threshold (a dark piece filling it,
    // whose grey passes for the sheet's) is left out, the plane fitted again, and that cell given the plane's lightness instead.
    var keep = m.map(function (v) { return v != null; });
    for (var it = 0; it < 2; it++) { var S = [0, 0, 0, 0, 0, 0, 0, 0, 0], ok = 0;
      m.forEach(function (v, q) { if (!keep[q]) return; var x = q % n, y = (q - x) / n; ok++; S[0] += x * x; S[1] += x * y; S[2] += x; S[3] += y * y; S[4] += y; S[5]++; S[6] += x * v; S[7] += y * v; S[8] += v; });
      if (ok < n) return; var M = [[S[0], S[1], S[2]], [S[1], S[3], S[4]], [S[2], S[4], S[5]]], r = [S[6], S[7], S[8]], det = function (X) { return X[0][0] * (X[1][1] * X[2][2] - X[1][2] * X[2][1]) - X[0][1] * (X[1][0] * X[2][2] - X[1][2] * X[2][0]) + X[0][2] * (X[1][0] * X[2][1] - X[1][1] * X[2][0]); }, D = det(M);
      if (!D) return; var cf = [0, 1, 2].map(function (k) { return det(M.map(function (row, j) { return row.map(function (e, c) { return c === k ? r[j] : e; }); })) / D; });
      var pl = m.map(function (v, q) { var x = q % n; return cf[0] * x + cf[1] * (q - x) / n + cf[2]; });
      keep = m.map(function (v, q) { return v != null && Math.abs(v - pl[q]) <= T; }); }
    m = m.map(function (v, q) { return keep[q] ? v : pl[q]; }); // the cells on the fall-off as read, the ones off it from the plane
    if (m.some(function (v) { return v == null; }) || Math.max.apply(null, m) - Math.min.apply(null, m) < T * K.bgRamp) return; // even light: left as it is
    for (i = 0; i < w * h; i++) { var fx = Math.min(n - 1, Math.max(0, (i % w) / cw - 0.5)), fy = Math.min(n - 1, Math.max(0, (i / w | 0) / chh - 0.5)), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(n - 1, x0 + 1), y1 = Math.min(n - 1, y0 + 1), ax = fx - x0, ay = fy - y0;
      k = (m[y0 * n + x0] * (1 - ax) + m[y0 * n + x1] * ax) * (1 - ay) + (m[y1 * n + x0] * (1 - ax) + m[y1 * n + x1] * ax) * ay; L[i] += c0[0] - k; }
  }

  // the surface the pieces lie on, as segment's note says: {idx: full-size pixel indices to sample, lab: its mean colour, touch}, or null
  function floor(L, A, B, w, h) {
    var S = Math.max(1, Math.round(Math.max(w, h) / K.edgeSide)), sw = Math.floor(w / S), sh = Math.floor(h / S), N = sw * sh, id = new Int32Array(N).fill(-1), regs = [], i, p, q;
    var at = function (j) { return (Math.floor(j / sw) * S) * w + (j % sw) * S; }, step = function (a, b) { a = at(a); b = at(b); return Math.sqrt((L[a] - L[b]) * (L[a] - L[b]) + (A[a] - A[b]) * (A[a] - A[b]) + (B[a] - B[b]) * (B[a] - B[b])); };
    for (i = 0; i < N; i++) { if (id[i] >= 0) continue; var r = { n: 0, px: [], adj: {} }, st = [i]; id[i] = regs.length;
      while (st.length) { p = st.pop(); r.n++; r.px.push(p); var x = p % sw, y = (p - x) / sw;
        [x > 0 ? p - 1 : -1, x < sw - 1 ? p + 1 : -1, y > 0 ? p - sw : -1, y < sh - 1 ? p + sw : -1].forEach(function (q2) { if (q2 >= 0 && id[q2] < 0 && step(p, q2) < K.floorStep) { id[q2] = regs.length; st.push(q2); } }); }
      regs.push(r); }
    var piece = function (r) { return r.n >= N * K.floorPiece[0] && r.n <= N * K.floorPiece[1]; };
    for (i = 0; i < N; i++) [i % sw < sw - 1 ? i + 1 : -1, i + sw < N ? i + sw : -1].forEach(function (q2) { if (q2 < 0 || id[q2] === id[i]) return; var a = regs[id[i]], b = regs[id[q2]]; if (piece(b)) a.adj[id[q2]] = 1; if (piece(a)) b.adj[id[i]] = 1; });
    var best = null; regs.forEach(function (r) { if (r.n < N * K.floorShare) return; r.touch = Object.keys(r.adj).length; if (!best || r.touch > best.touch) best = r; });
    if (!best || best.touch < K.scaleMin) return null;
    var idx = best.px.filter(function (j, k) { return k % 3 === 0; }).map(at), lab3 = [0, 0, 0]; idx.forEach(function (j) { lab3[0] += L[j] / idx.length; lab3[1] += A[j] / idx.length; lab3[2] += B[j] / idx.length; });
    return { idx: idx, lab: lab3, touch: best.touch };
  }
  // THE FLOOR BY ITS TINT, CELL BY CELL (owner photos of 42218 in a cardboard box, 31 Dec: the box's own shade, darker toward its walls and
  // corners, is no plane, and half the floor came out as one piece with the black parts on it): in linear light a surface in less light keeps
  // its chromaticity (each channel's share) and only its brightness drops, so a pixel is the floor where its chromaticity is within K.cfNear
  // of the floor's (the samples' median) and its brightness within K.cfRatio of the floor's near it (cells K.cfCellMm across: the K.cfHigh
  // brightness of the floor-tinted pixels in each, cells with too few borrowing from their neighbours). Only on a tinted floor (tint).
  function tintFloor(d, ch, edge, w, h, mmPerPx, m0) {
    var N = w * h, S = new Float32Array(N), cr = new Float32Array(N), cb = new Float32Array(N), i;
    var lut = []; for (i = 0; i <= K.byte; i++) lut.push(i);
    var lin = [0, 1, 2].map(function () { return lut.map(function (v) { return srgb2lin(v); }); });
    for (i = 0; i < N; i++) { var r = lin[0][d[i * ch]], g = lin[1][d[i * ch + 1]], b = lin[2][d[i * ch + 2]], s = r + g + b; S[i] = s; cr[i] = s ? r / s : 1 / 3; cb[i] = s ? b / s : 1 / 3; }
    // (the floor's tint: the commonest among the samples, 0.01 bins, then the mean of those near it; a median is pulled off by lit walls)
    var Hc = {}, best = null; edge.forEach(function (j) { var k = Math.round(cr[j] * 100) + ',' + Math.round(cb[j] * 100); Hc[k] = (Hc[k] || 0) + 1; if (!best || Hc[k] > Hc[best]) best = k; });
    var c0 = best.split(',').map(function (v) { return v / 100; }), sr = 0, sb = 0, sn = 0; edge.forEach(function (j) { if (Math.hypot(cr[j] - c0[0], cb[j] - c0[1]) < K.cfNear) { sr += cr[j]; sb += cb[j]; sn++; } }); if (sn) c0 = [sr / sn, sb / sn];
    var cell = Math.max(8, Math.round(K.cfCellMm / mmPerPx));
    var nx = Math.ceil(w / cell), ny = Math.ceil(h / cell), bg = [], tr = [], tb = [];
    // (the tint itself drifts across a floor lit by a window on one side and a lamp on the other: each cell's own, from the pixels within
    // K.cfWide of the floor's, then its brightness from those within K.cfNear of the cell's own tint)
    for (var cy = 0; cy < ny; cy++) for (var cx = 0; cx < nx; cx++) { var v = [], tot = 0, ar = [], ab = [], ys = cy * cell, ye = Math.min(h, (cy + 1) * cell), xs = cx * cell, xe = Math.min(w, (cx + 1) * cell), x, y, j;
      for (y = ys; y < ye; y += 2) for (x = xs; x < xe; x += 2) { j = y * w + x; tot++; if (Math.hypot(cr[j] - c0[0], cb[j] - c0[1]) < K.cfWide) { ar.push(cr[j]); ab.push(cb[j]); } }
      if (ar.length <= tot * K.cfShare) { bg.push(null); tr.push(null); tb.push(null); continue; }
      var mr = median(ar), mb = median(ab);
      for (y = ys; y < ye; y += 2) for (x = xs; x < xe; x += 2) { j = y * w + x; if (Math.hypot(cr[j] - mr, cb[j] - mb) < K.cfNear) v.push(S[j]); }
      var ok = v.length > tot * K.cfShare; bg.push(ok ? pct(v, K.cfHigh) : null); tr.push(ok ? mr : null); tb.push(ok ? mb : null); }
    var fill = function (a) { for (var pass = 0; pass < nx + ny && a.some(function (v) { return v == null; }); pass++) a = a.map(function (v, q) { if (v != null) return v; var x = q % nx, y = (q - x) / nx, s = 0, c = 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { var X = x + o[0], Y = y + o[1]; if (X >= 0 && Y >= 0 && X < nx && Y < ny && a[Y * nx + X] != null) { s += a[Y * nx + X]; c++; } }); return c ? s / c : null; }); return a; };
    bg = fill(bg); tr = fill(tr); tb = fill(tb);
    if (bg.some(function (v) { return v == null; })) return null;
    var fg = new Uint8Array(N);
    for (i = 0; i < N; i++) { if (m0 && !m0[i]) continue; var px = i % w, py = (i - px) / w, fx = Math.min(nx - 1, Math.max(0, px / cell - 0.5)), fy = Math.min(ny - 1, Math.max(0, py / cell - 0.5)), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(nx - 1, x0 + 1), y1 = Math.min(ny - 1, y0 + 1), ax = fx - x0, ay = fy - y0;
      var bil = function (a) { return (a[y0 * nx + x0] * (1 - ax) + a[y0 * nx + x1] * ax) * (1 - ay) + (a[y1 * nx + x0] * (1 - ax) + a[y1 * nx + x1] * ax) * ay; };
      var B0 = bil(bg), ra = B0 ? S[i] / B0 : 1, fr = Math.hypot(cr[i] - bil(tr), cb[i] - bil(tb));
      if (fr > K.cfNear * K.cfFar || ra > K.cfRatio[1] || ra < K.cfRatio[0]) fg[i] = 1; }
    return fg;
  }
  // the convex hull of full-size pixel indices (monotone chain), filled row by row: 1 inside, 0 outside
  function hullMask(idx, w, h) {
    var P = idx.map(function (j) { return [j % w, (j / w) | 0]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], hi = [], k;
    for (k = 0; k < P.length; k++) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], P[k]) <= 0) lo.pop(); lo.push(P[k]); }
    for (k = P.length - 1; k >= 0; k--) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], P[k]) <= 0) hi.pop(); hi.push(P[k]); }
    var H = lo.slice(0, -1).concat(hi.slice(0, -1)), m = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) { var a = Infinity, b = -Infinity;
      for (k = 0; k < H.length; k++) { var p = H[k], q = H[(k + 1) % H.length]; if ((p[1] <= y && q[1] >= y) || (q[1] <= y && p[1] >= y)) { var x = p[1] === q[1] ? Math.min(p[0], q[0]) : p[0] + (y - p[1]) * (q[0] - p[0]) / (q[1] - p[1]); if (x < a) a = x; if (p[1] === q[1]) x = Math.max(p[0], q[0]); if (x > b) b = x; } }
      for (var x2 = Math.max(0, Math.ceil(a)); x2 <= Math.min(w - 1, b); x2++) m[y * w + x2] = 1; }
    return m;
  }
  // A CAST SHADOW LIES ON THE SIDE OF ITS PIECE AWAY FROM THE LIGHT (tools/lego-pile.js --side, 30 Dec: in a low side light the shadows
  // are as dark as the black pieces and joined them; taken by tint alone, tan and yellow pieces went with them). The candidates are the
  // dark pixels with the surface's tint (tint). The light's direction is the one of K.castDirs in which the most candidates have a piece
  // within reach behind them; a candidate is a shadow only when, looking back that way through candidates, a piece is within
  // reach (K.castMm, the longest shadow). A tan piece lying alone has nothing behind it, and stays.
  function castShadows(fg, sh, tint, w, h, reach) {
    var C = new Uint8Array(w * h), i, k, n = K.castDirs, best = -1, bd = 0;
    for (i = 0; i < w * h; i++) if (fg[i] && tint(i)) C[i] = 1;
    var dirs = []; for (k = 0; k < n; k++) dirs.push([Math.cos(2 * Math.PI * k / n), Math.sin(2 * Math.PI * k / n)]);
    var at = function (i, d, s) { var x = i % w + Math.round(d[0] * s), y = ((i / w) | 0) + Math.round(d[1] * s); return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; };
    var reached = function (i, d) { for (var s = 1; s <= reach; s++) { var q = at(i, d, s); if (q < 0 || !fg[q]) return false; if (!C[q]) return true; } return false; };
    dirs.forEach(function (d, k2) { var c = 0; for (var j = 0; j < w * h; j += Math.max(1, K.castSample | 0)) if (C[j] && reached(j, d)) c++; if (c > bd) { bd = c; best = k2; } });
    if (best < 0) return null;
    var d = dirs[best], out = new Uint8Array(w * h);
    for (i = 0; i < w * h; i++) { if (!C[i]) continue;
      if (reached(i, d)) out[i] = 1; }
    for (i = 0; i < w * h; i++) if (out[i]) { fg[i] = 0; sh[i] = 1; }
    return out;
  }
  function segment(img, opt) {
    opt = opt || {};
    var w = img.w, h = img.h, d = img.data, ch = img.ch || 3, T = opt.delta || K.sheetDelta, minPx = opt.minPx || K.minPx;
    var within = opt.within, edge = [];
    // THE SURFACE'S SAMPLES: inside the sheet when there is one, else the photo's border (pieces are placed away from it)
    if (within) { for (var i = 0; i < w * h; i += 3) if (within[i]) edge.push(i); }
    else { for (var x = 0; x < w; x += 2) edge.push(x, (h - 1) * w + x); for (var y = 0; y < h; y += 2) edge.push(y * w, y * w + w - 1); }
    // EXPOSURE FROM THE PHOTO: a plain light-grey surface is a white sheet in less light, so the photo is brought up until it is white
    // (a dim room); a coloured or dark surface says nothing about the light and is left as it is.
    var g = [0, 1, 2].map(function (k) { return median(edge.map(function (j) { return d[j * ch + k]; })); }), gm = (g[0] + g[1] + g[2]) / 3, gain = [1, 1, 1];
    if (gm > K.byte * K.dimFloor && gm < K.byte * K.dimTop && Math.max(g[0], g[1], g[2]) - Math.min(g[0], g[1], g[2]) < gm * K.greyShare) gain = g.map(function (c) { return K.byte / c; });
    var L = new Float32Array(w * h), A = new Float32Array(w * h), B = new Float32Array(w * h), cl = function (v) { return v > K.byte ? K.byte : Math.round(v); };
    for (i = 0; i < w * h; i++) { var c = lab(cl(d[i * ch] * gain[0]), cl(d[i * ch + 1] * gain[1]), cl(d[i * ch + 2] * gain[2])); L[i] = c[0]; A[i] = c[1]; B[i] = c[2]; }
    // THE SURFACE'S OWN COLOURS AND SPREAD (a patterned sheet has two, wood a band of browns, carpet a speckle): up to K.surfaceK centres
    // by k-means over the samples; a pixel is a piece where it is farther from every centre than the samples themselves mostly are.
    // LIGHT FROM THE SHEET: a light falling off across a plain sheet makes its far side darker than the threshold allows, read as one piece.
    // The sheet's own lightness is read in K.bgCells cells (the median of the samples near its colour in each) and each pixel's lightness
    // is put back to the sheet's as if the light were even (cells with no sheet borrow from their neighbours).
    // WHAT THE PIECES LIE ON (owner photos, 29 Dec: pieces in an open cardboard box on a blanket, a sheet beside it): the border is then the
    // blanket, not the surface. The photo is split into smooth regions (neighbours within K.floorStep, at about K.edgeSide px); the surface is
    // the large one (K.floorShare of the photo or more) that touches the most piece-sized regions, since pieces lie on it. Looked for only when the border is clearly mixed
    // (its spread over K.floorMixed), and used only when most of the border is not its colour (K.floorBorder): on a sheet, a plain table or a wood top the border is what the pieces lie on, and nothing changes.
    var floorBox = null, inside = null;
    if (!within && !opt.border) {
      var sp0 = surface(edge.map(function (j) { return [L[j], A[j], B[j]]; })).spread, fl = sp0 > K.floorMixed ? floor(L, A, B, w, h) : null;
      if (fl) { var cf = surface(fl.idx.map(function (j) { return [L[j], A[j], B[j]]; })), Tf = Math.max(T, cf.spread), on = edge.filter(function (j) { return near(cf.c, L[j], A[j], B[j]) <= Tf; }).length / edge.length;
        if (on < K.floorBorder) { edge = fl.idx; floorBox = [w, h, 0, 0]; fl.idx.forEach(function (j) { var fx = j % w, fy = (j - fx) / w; if (fx < floorBox[0]) floorBox[0] = fx; if (fy < floorBox[1]) floorBox[1] = fy; if (fx > floorBox[2]) floorBox[2] = fx; if (fy > floorBox[3]) floorBox[3] = fy; });
          // THE PIECES LIE ON THE FLOOR (owner photo, 30 Dec: the box walls, the blanket and every dark piece came out as one region of 433):
          // only what lies within the floor's outline (its convex hull) can be a piece; the walls and what is beyond them are not looked at
          if (K.floorHull) inside = hullMask(fl.idx, w, h); } }
    }
    level(L, A, B, edge, [0, 1, 2].map(function (k) { return median(edge.map(function (q) { return [L, A, B][k][q]; })); }), w, h, T);
    var cs = surface(edge.map(function (j) { return [L[j], A[j], B[j]]; }));
    T = Math.max(T, cs.spread);
    var fg = new Uint8Array(w * h);
    // a SHADOW is the surface a little darker, the same hue: not a piece, on any surface (so a piece measures the same on white or wood)
    // A white piece on a white sheet is all such shade: a patch of shade that touches no piece is a piece itself; one that does is its shadow.
    // A PLAIN SURFACE (one colour, as even as a sheet) shows each piece's shadow ring, and the references (drawn on white) carry it: kept.
    // A TEXTURED ONE hides the ring in its grain: shadows go, specks go (opened by a pixel), and each piece is grown back by the ring's
    // width (K.ringMm, as the references measure it), so a piece measures alike on the sheet and on the wood.
    var textured = cs.spread > K.sheetDelta || cs.c.length > 1, sh = new Uint8Array(w * h);
    // A SHADOW IS THE SURFACE IN LESS LIGHT, SO ITS TINT IS THE SURFACE'S (owner photo 68470323, 30 Dec: in a low side light the shadows are as
    // dark as the black pieces beside them, and lightness cannot part them; tools/lego-pile.js --side). In linear light a shadow is the
    // surface's colour scaled down, so its chromaticity (each channel's share) stays the surface's, while black and grey plastic is neutral.
    // Used only on a tinted surface (cardboard, wood: its chromaticity over K.tintMin from neutral), where neutral pieces stand apart from it.
    var tint = null;
    if (K.tintShadow) { var lr = [0, 0, 0], chrom = function (j, o) { var r = srgb2lin(Math.min(K.byte, d[j * ch] * gain[0])), g2 = srgb2lin(Math.min(K.byte, d[j * ch + 1] * gain[1])), b2 = srgb2lin(Math.min(K.byte, d[j * ch + 2] * gain[2])), s = r + g2 + b2; o[0] = s ? r / s : 1 / 3; o[1] = s ? b2 / s : 1 / 3; return s; };
      var acc = [0, 0], tmp = [0, 0], sumS = [];
      edge.forEach(function (j) { sumS.push(chrom(j, tmp)); acc[0] += tmp[0] / edge.length; acc[1] += tmp[1] / edge.length; });
      var bright = median(sumS);
      if (Math.hypot(acc[0] - 1 / 3, acc[1] - 1 / 3) > K.tintMin) tint = function (j) { var s = chrom(j, tmp); return s < bright && s > bright * K.tintDark && Math.hypot(tmp[0] - acc[0], tmp[1] - acc[1]) < K.tintNear; }; }
        for (i = 0; i < w * h; i++) if ((!within || within[i]) && (!inside || inside[i]) && near(cs.c, L[i], A[i], B[i]) > T) { if (textured && shade(cs.c, L[i], A[i], B[i], T)) sh[i] = 1; else fg[i] = 1; }
    // (the floor by its tint, tintFloor: taken out of the regions once they are cut, below)
    var tfPost = K.cfOn && tint && !within && opt.pieces ? tintFloor(d, ch, edge, w, h, opt.mmPerPx || K.mmPerPx, inside) : null;
    var cast = null;
    if (textured && tint && !opt.noCast) cast = castShadows(fg, sh, tint, w, h, Math.round(K.castMm / (opt.mmPerPx || K.mmPerPx)));
    var core = null; if (textured) { unshadow(fg, sh, w, h); fg = specks(open1(fg, w, h), w, h, minPx); core = K.coreHoles ? fg : null; var ringR = Math.round(K.ringMm / (opt.mmPerPx || K.mmPerPx)); fg = grow(fg, w, h, Math.round(K.ringMm / (opt.mmPerPx || K.mmPerPx)), (function () { var m0 = within || inside; if (!cast) return m0; var a = new Uint8Array(w * h); for (var j = 0; j < w * h; j++) a[j] = (!m0 || m0[j]) && !cast[j] ? 1 : 0; return a; })()); } // (the ring is not grown back over a cast shadow)
    var sl = cs.c[0][0], sa = cs.c[0][1], sb = cs.c[0][2];
    var lab_ = new Int32Array(w * h).fill(-1), regions = [], stack = [];
    for (i = 0; i < w * h; i++) {
      if (!fg[i] || lab_[i] >= 0) continue;
      var id = regions.length, pix = [], x0 = w, y0 = h, x1 = 0, y1 = 0; stack.push(i); lab_[i] = id;
      while (stack.length) {
        var p = stack.pop(), px = p % w, py = (p - px) / w; pix.push(p);
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var qx = px + dx, qy = py + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
          var q = qy * w + qx; if (fg[q] && lab_[q] < 0) { lab_[q] = id; stack.push(q); }
        }
      }
      regions.push({ id: id, pix: pix, x0: x0, y0: y0, x1: x1, y1: y1 });
    }
    regions = regions.filter(function (r) { return r.pix.length >= minPx; });
    // PIECES TOUCHING IN A PILE (opt.split: photos only, never a reference's single piece; owner photos and tools/lego-pile.js, 29 Dec: a pile came out as one blob): a region many times the middle
    // one's size (K.splitBig) is cut along its colour edges (the step between pixels K.splitEdge apart over K.splitStep, so a piece's own
    // shading passes and two pieces' meeting does not), its parts found, and the edge pixels given back to the part they touch
    if (regions.length && opt.split) {
      var sz = regions.map(function (r) { return r.pix.length; }).sort(function (a, b) { return a - b; }), bigN = w * h * (opt.pieces ? K.splitPieces : K.splitShare), kept = [], D2 = K.splitEdge;
      var dl = function (a, b) { return Math.sqrt((L[a] - L[b]) * (L[a] - L[b]) + (A[a] - A[b]) * (A[a] - A[b]) + (B[a] - B[b]) * (B[a] - B[b])); };
      regions.forEach(function (r) { if (r.pix.length <= bigN) { kept.push(r); return; }
        // part[p]: 0 not yet placed, -1 an edge pixel (given back below), k + 1 the k-th part
        var part = pixelParts(w * h, r.pix), edgeP = [], parts = [], nb = function (p) { var px = p % w, py = (p - px) / w; return [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1]; };
        // (HOLES ARE NO EDGE: owner photos of 42218, 31 Dec, where a beam was cut into bits along its own holes' dark shadows; a small dark
        // patch inside the region, K.hmDark under its middle lightness and under K.hmMm2, is left out of the cut and given back after it)
        var hm = K.hmOn && opt.pieces ? (function () { var Lr = median(r.pix.map(function (p) { return L[p]; })), dark = new Set(), seen = new Set(), out = new Set(), mx = K.hmMm2 / ((opt.mmPerPx || K.mmPerPx) * (opt.mmPerPx || K.mmPerPx));
          r.pix.forEach(function (p) { if (L[p] < Lr - K.hmDark) dark.add(p); });
          dark.forEach(function (p0) { if (seen.has(p0)) return; var pix = [], st = [p0]; seen.add(p0); while (st.length) { var p = st.pop(), px = p % w; pix.push(p); [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w].forEach(function (q) { if (dark.has(q) && !seen.has(q)) { seen.add(q); st.push(q); } }); }
            if (pix.length <= mx) pix.forEach(function (p) { out.add(p); }); });
          return out; })() : null;
        r.pix.forEach(function (p) { var px = p % w, py = (p - px) / w, e = 0;
          if (hm && hm.has(p)) { part.set(p, -1); edgeP.push(p); return; }
          if (px >= D2 && px < w - D2 && !(hm && (hm.has(p - D2) || hm.has(p + D2)))) e = Math.max(e, dl(p - D2, p + D2)); if (py >= D2 && py < h - D2 && !(hm && (hm.has(p - D2 * w) || hm.has(p + D2 * w)))) e = Math.max(e, dl(p - D2 * w, p + D2 * w));
          // (A DARK PIECE'S EDGES ARE SOFTER, owner photos of 42218, 1 Jan: black tyres among black and dark grey pieces came out as one region;
          // a step of colour means as much at a fraction of the light: under K.splitDarkL the step asked shrinks with the lightness, to K.splitDarkFloor;
          // only where pieces are matched for the scale (opt.dark, scaleFromPieces): in the reading itself (opt.pieces) it cut junk into piece-like bits, non-LEGO photos 15.5 -> 18.1%; nor in carveBeams' plain cut, where a dark beam's hole shadows are steps of its own, tools/checks/lego-floor.js)
          if (e > K.splitStep * (!opt.dark ? 1 : Math.max(K.splitDarkFloor, Math.min(1, L[p] / K.splitDarkL)))) { part.set(p, -1); edgeP.push(p); } else part.set(p, 0); });
        r.pix.forEach(function (s0) { if (part.get(s0) !== 0) return; var k = parts.length + 1, pix = [], st = [s0], ml = 0, ma = 0, mb = 0; part.set(s0, k);
          while (st.length) { var p = st.pop(); pix.push(p); ml += L[p]; ma += A[p]; mb += B[p]; nb(p).forEach(function (q) { if (q >= 0 && part.get(q) === 0) { part.set(q, k); st.push(q); } }); }
          // (a part the surface's colour is the shadow ring grown back round the pieces: given back with the edges, not a piece)
          if (near(cs.c, ml / pix.length, ma / pix.length, mb / pix.length) <= T) { pix.forEach(function (p) { part.set(p, -1); edgeP.push(p); }); pix = []; }
          parts.push(pix); });
        // (the edge pixels back to a part they touch, ring by ring, so each part keeps its outline; each ring only the edge pixels next to
        // the last one given, owner photo of a hand and a pulley, 31 Dec: every pixel left asked again each ring took 200 s)
        for (var ring = edgeP, pass = 0; ring.length && pass < r.pix.length; pass++) { var give = [], nx = new Set();
          ring.forEach(function (p) { if (part.get(p) !== -1) return; var got = 0; nb(p).forEach(function (q) { var v = q >= 0 ? part.get(q) : 0; if (v > 0) got = v; }); if (got) give.push([p, got]); });
          if (!give.length) break; give.forEach(function (g) { part.set(g[0], g[1]); parts[g[1] - 1].push(g[0]); });
          give.forEach(function (g) { nb(g[0]).forEach(function (q) { if (q >= 0 && part.get(q) === -1) nx.add(q); }); }); ring = []; nx.forEach(function (q) { ring.push(q); }); }
        // (A PIECE'S OWN SHINE IS NO EDGE, owner photos of 42218, 31 Dec: beams came out as 5-25 mm2 bits between their highlights; touching
        // parts whose mean colours are within K.joinDE are one again while no bigger than K.joinMm2 (a long beam), so only a real change of colour parts two pieces)
        if (K.joinDE && opt.pieces) { var up = parts.map(function (q, i) { return i; }), fd = function (i) { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
          var sz = parts.map(function (q) { return q.length; }), mpx = opt.mmPerPx || K.mmPerPx, big = K.joinMm2 / (mpx * mpx);
          var mean = parts.map(function (q) { var l = 0, a = 0, b = 0; q.forEach(function (p) { l += L[p]; a += A[p]; b += B[p]; }); var n = Math.max(1, q.length); return [l / n, a / n, b / n]; });
          parts.forEach(function (q, i) { q.forEach(function (p) { var px = p % w; [px < w - 1 ? p + 1 : -1, p + w].forEach(function (o) { var j = o >= 0 ? part.get(o) : 0; if (!(j > 0) || j - 1 === i) return; var a2 = fd(i), b2 = fd(j - 1); if (a2 === b2) return;
            var M = mean[i], N = mean[j - 1]; if (Math.sqrt((M[0] - N[0]) * (M[0] - N[0]) + (M[1] - N[1]) * (M[1] - N[1]) + (M[2] - N[2]) * (M[2] - N[2])) < K.joinDE && sz[a2] + sz[b2] <= big) { up[a2] = b2; sz[b2] += sz[a2]; } }); }); });
          var grp = {}; parts.forEach(function (q, i) { var g = fd(i); (grp[g] = grp[g] || []).push(q); }); parts = Object.keys(grp).map(function (g) { return [].concat.apply([], grp[g]); }); }
        r.pix.forEach(function (p) { lab_[p] = -1; });
        parts.forEach(function (pix) { if (pix.length < minPx) return; var x0 = w, y0 = h, x1 = 0, y1 = 0; pix.forEach(function (p) { var px = p % w, py = (p - px) / w; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; });
          kept.push({ id: -1, pix: pix, x0: x0, y0: y0, x1: x1, y1: y1 }); }); });
      regions = kept; regions.forEach(function (r, k) { if (r.id !== k) { r.pix.forEach(function (p) { lab_[p] = k; }); r.id = k; } });
    }
    // (the floor by its tint taken out of the regions once they are cut, each region's pieces left found again: the cut itself,
    // tuned on the surface test, is left as it was)
    if (tfPost) { var kept2 = []; regions.forEach(function (r) { var left = r.pix.filter(function (p) { return tfPost[p]; }); if (left.length === r.pix.length) { kept2.push(r); return; }
        r.pix.forEach(function (p) { lab_[p] = -1; }); var S2 = new Set(left), seen = new Set();
        left.forEach(function (p0) { if (seen.has(p0)) return; var pix = [], st = [p0]; seen.add(p0);
          while (st.length) { var p = st.pop(), px = p % w; pix.push(p); [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w].forEach(function (q) { if (S2.has(q) && !seen.has(q)) { seen.add(q); st.push(q); } }); }
          if (pix.length < minPx) return; var x0 = w, y0 = h, x1 = 0, y1 = 0; pix.forEach(function (p) { var x = p % w, y = (p - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
          kept2.push({ id: -1, pix: pix, x0: x0, y0: y0, x1: x1, y1: y1, from: r }); }); });
      // (each piece left given back the ring round it, out of what its region held, as the references carry it)
      if (textured) { var own = new Int32Array(w * h).fill(-1), was = new Uint8Array(w * h); kept2.forEach(function (r, k) { r.pix.forEach(function (p) { own[p] = k; }); if (r.from) r.from.pix.forEach(function (p) { was[p] = 1; }); });
        var fr2 = []; kept2.forEach(function (r, k) { if (r.from) r.pix.forEach(function (p) { fr2.push(p); }); });
        for (var g2 = 0; g2 < ringR && fr2.length; g2++) { var nf2 = []; fr2.forEach(function (p) { var px = p % w, k = own[p], R2 = kept2[k]; [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w].forEach(function (q) { if (q >= 0 && q < w * h && was[q] && own[q] < 0) { own[q] = k; nf2.push(q); R2.pix.push(q); var qx = q % w, qy = (q - qx) / w; if (qx < R2.x0) R2.x0 = qx; if (qx > R2.x1) R2.x1 = qx; if (qy < R2.y0) R2.y0 = qy; if (qy > R2.y1) R2.y1 = qy; } }); }); fr2 = nf2; } }
      kept2.forEach(function (r) { delete r.from; });
      regions = kept2; regions.forEach(function (r, k) { r.pix.forEach(function (p) { lab_[p] = k; }); r.id = k; }); }
    // PIECES TOUCHING, CUT AT THEIR NECK (under the tint floor, after the colour-edge cut: hand-marked owner photos of 42218, 31 Dec, pieces lying
    // against each other came out as one): in a region over K.wsMinMm2, the pixels more than K.wsMm from its edge are its cores; two
    // cores or more (each K.wsCoreMm2 or more) are two pieces or more, and every pixel goes to the core it reaches first
    if (tfPost && K.wsOn && opt.split) { var mmp = opt.mmPerPx || K.mmPerPx, out3 = [], r0 = K.wsMm / mmp, big3 = K.wsMinMm2 / (mmp * mmp), coreMin = K.wsCoreMm2 / (mmp * mmp);
      regions.forEach(function (r) { if (r.pix.length < big3) { out3.push(r); return; }
        var bw = r.x1 - r.x0 + 3, bh = r.y1 - r.y0 + 3, D = new Float32Array(bw * bh), j, x, y;
        r.pix.forEach(function (p) { var px = p % w, py = (p - px) / w; D[(py - r.y0 + 1) * bw + px - r.x0 + 1] = Infinity; });
        for (y = 1; y < bh - 1; y++) for (x = 1; x < bw - 1; x++) { j = y * bw + x; if (D[j]) D[j] = Math.min(D[j], D[j - 1] + 1, D[j - bw] + 1, D[j - bw - 1] + Math.SQRT2, D[j - bw + 1] + Math.SQRT2); }
        for (y = bh - 2; y > 0; y--) for (x = bw - 2; x > 0; x--) { j = y * bw + x; if (D[j]) D[j] = Math.min(D[j], D[j + 1] + 1, D[j + bw] + 1, D[j + bw + 1] + Math.SQRT2, D[j + bw - 1] + Math.SQRT2); }
        var lab3 = new Int32Array(bw * bh).fill(-1), cores = [], k3 = 0;
        for (j = 0; j < bw * bh; j++) { if (D[j] < r0 || lab3[j] >= 0) continue; var st = [j], pix = []; lab3[j] = k3;
          while (st.length) { var q = st.pop(); pix.push(q); [q - 1, q + 1, q - bw, q + bw].forEach(function (t) { if (D[t] >= r0 && lab3[t] < 0) { lab3[t] = k3; st.push(t); } }); }
          if (pix.length < coreMin) pix.forEach(function (q) { lab3[q] = -2; }); else { cores.push(pix); k3++; } }
        for (j = 0; j < bw * bh; j++) if (lab3[j] === -2) lab3[j] = -1;
        if (cores.length < 2) { out3.push(r); return; }
        // (each pixel to the core it reaches first, ring by ring through the region)
        var front = [].concat.apply([], cores);
        while (front.length) { var nf = []; front.forEach(function (q) { [q - 1, q + 1, q - bw, q + bw].forEach(function (t) { if (D[t] && lab3[t] < 0) { lab3[t] = lab3[q]; nf.push(t); } }); }); front = nf; }
        var parts = cores.map(function () { return []; }); r.pix.forEach(function (p) { var px = p % w, py = (p - px) / w, v = lab3[(py - r.y0 + 1) * bw + px - r.x0 + 1]; if (v >= 0) parts[v].push(p); });
        parts.forEach(function (pix) { if (pix.length < minPx) return; var x0 = w, y0 = h, x1 = 0, y1 = 0; pix.forEach(function (p) { var px = p % w, py = (p - px) / w; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }); out3.push({ id: -1, pix: pix, x0: x0, y0: y0, x1: x1, y1: y1 }); }); });
      regions = out3; regions.forEach(function (r, k) { r.pix.forEach(function (p) { lab_[p] = k; }); r.id = k; }); }
    var onSurface = function (i) { return !!sh[i] || near(cs.c, L[i], A[i], B[i]) <= T; };
    return { mmPerPx: opt.mmPerPx, core: core, floorBox: floorBox, onSurface: onSurface, textured: textured, regions: regions, L: L, A: A, B: B, sheet: [sl, sa, sb], label: lab_, w: w, h: h };
  }

  // 3-4. ONE REGION'S MEASURES.
  var G = K.grid;
  function measure(seg, r, mmPerPx) {
    var w = seg.w, n = r.pix.length, mx = 0, my = 0, i, p;
    for (i = 0; i < n; i++) { p = r.pix[i]; mx += p % w; my += (p - p % w) / w; }
    mx /= n; my /= n;
    var sxx = 0, syy = 0, sxy = 0;
    for (i = 0; i < n; i++) { p = r.pix[i]; var dx = p % w - mx, dy = (p - p % w) / w - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    var th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    // A SQUARE-ISH PIECE (a 2x2, a round tile) HAS NO LONG AXIS: its moments point anywhere, and a box along the diagonal reads a 16 mm square as
    // 22 mm. Where the two moments are within K.squareEig of each other, the axis is the turn (in whole degrees) whose box is smallest.
    var tr = sxx + syy, dt = Math.sqrt((sxx - syy) * (sxx - syy) + 4 * sxy * sxy), l1 = (tr + dt) / 2, l2 = (tr - dt) / 2;
    if (l2 > 0 && l1 / l2 < K.squareEig) { var bestA = Infinity;
      for (var a = 0; a < Math.PI / 2; a += K.squareTurn) { var ca = Math.cos(a), sa = Math.sin(a), a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (i = 0; i < n; i++) { p = r.pix[i]; var qx = p % w - mx, qy = (p - p % w) / w - my, pu = qx * ca + qy * sa, pv = -qx * sa + qy * ca;
          if (pu < a0) a0 = pu; if (pu > a1) a1 = pu; if (pv < b0) b0 = pv; if (pv > b1) b1 = pv; }
        var ar = (a1 - a0 + 1) * (b1 - b0 + 1); if (ar < bestA) { bestA = ar; th = a; } } }
    var c = Math.cos(th), s = Math.sin(th);
    var u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, U = new Float32Array(n), V = new Float32Array(n);
    for (i = 0; i < n; i++) { p = r.pix[i]; var ex = p % w - mx, ey = (p - p % w) / w - my; U[i] = ex * c + ey * s; V[i] = -ex * s + ey * c;
      if (U[i] < u0) u0 = U[i]; if (U[i] > u1) u1 = U[i]; if (V[i] < v0) v0 = V[i]; if (V[i] > v1) v1 = V[i]; }
    var len = (u1 - u0 + 1) * mmPerPx, wid = (v1 - v0 + 1) * mmPerPx, area = n * mmPerPx * mmPerPx;
    // holes: sheet pixels in the box not reachable from its edge
    var bw = r.x1 - r.x0 + 3, bh = r.y1 - r.y0 + 3, inR = new Uint8Array(bw * bh), seen = new Uint8Array(bw * bh), st = [0], holes = 0, holePx = 0;
    // (A HOLE THAT SHOWS THE SURFACE ONLY BLURRED, 31 Dec: every beam's reference counted no holes, its holes drawn soft and grey, so read as
    // the piece; a pixel nearer the surface's colour than the piece's own is no piece for counting holes)
    var pm = K.holeLight ? [0, 1, 2].map(function (k) { var a = [seg.L, seg.A, seg.B][k], v = []; for (var j = 0; j < n; j += 3) v.push(a[r.pix[j]]); return k ? median(v) : pct(v, K.holePiece); }) : null, sh0 = seg.sheet;
    for (i = 0; i < n; i++) { p = r.pix[i]; if (pm) { var dS = Math.hypot(seg.L[p] - sh0[0], seg.A[p] - sh0[1], seg.B[p] - sh0[2]), dP = Math.hypot(seg.L[p] - pm[0], seg.A[p] - pm[1], seg.B[p] - pm[2]); if (dS < dP) continue; }
      inR[((p - p % w) / w - r.y0 + 1) * bw + (p % w - r.x0 + 1)] = 1; }
    function flood(start) { var k = 0; st = [start]; seen[start] = 1; while (st.length) { var q = st.pop(), qx = q % bw, qy = (q - qx) / bw; k++;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { var ax = qx + o[0], ay = qy + o[1]; if (ax < 0 || ay < 0 || ax >= bw || ay >= bh) return; var a = ay * bw + ax; if (!inR[a] && !seen[a]) { seen[a] = 1; st.push(a); } }); } return k; }
    flood(0);
    for (i = 0; i < bw * bh; i++) if (!inR[i] && !seen[i]) { var k = flood(i); if (k * mmPerPx * mmPerPx > 2) { holes++; holePx += k; } }
    // the small picture: mask and shading over a G x G grid spanning the longer side, in the piece's own frame
    var lit = [], Ls = [], As = [], Bs = [];
    for (i = 0; i < n; i++) Ls.push(seg.L[r.pix[i]]);
    var Lmed = median(Ls), half = Math.max(u1 - u0, v1 - v0) / 2 + 1, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    var mask = new Float32Array(G * G), shd = new Float32Array(G * G), cnt = new Float32Array(G * G);
    for (i = 0; i < n; i++) { var gx = Math.floor((U[i] - cu + half) / (2 * half) * G), gy = Math.floor((V[i] - cv + half) / (2 * half) * G);
      if (gx < 0 || gy < 0 || gx >= G || gy >= G) continue; var g = gy * G + gx; cnt[g]++; shd[g] += seg.L[r.pix[i]] - Lmed; }
    // shading relative to the piece's own spread of lightness (so a black piece's faint studs count as a white one's): contrast-free
    var mean = 0, sq = 0; Ls.forEach(function (x) { mean += x; }); mean /= Ls.length; Ls.forEach(function (x) { sq += (x - mean) * (x - mean); });
    var span = Math.max(K.shadeSpan * Math.sqrt(sq / Ls.length), K.shadeFloor);
    var cell = (2 * half / G) * (2 * half / G);
    for (i = 0; i < G * G; i++) { mask[i] = Math.min(1, cnt[i] / cell); shd[i] = cnt[i] ? Math.max(-1, Math.min(1, shd[i] / cnt[i] / span)) : 0; }
    // colour: the region's core (eroded up to 3 pixels while a fifth of it is left), lightest three quarters: edges blend with the sheet
    var core = inR.slice();
    for (var e = 0; e < 3; e++) { var nx = core.slice(), left = 0;
      for (var yy = 1; yy < bh - 1; yy++) for (var xx = 1; xx < bw - 1; xx++) { var ii = yy * bw + xx; if (!core[ii]) continue;
        if (!core[ii - 1] || !core[ii + 1] || !core[ii - bw] || !core[ii + bw]) nx[ii] = 0; else left++; }
      if (left < Math.max(K.coreMin, n * K.coreLeft)) break; core = nx; }
    for (i = 0; i < n; i++) { p = r.pix[i]; if (core[((p - p % w) / w - r.y0 + 1) * bw + (p % w - r.x0 + 1)]) lit.push(p); }
    if (lit.length < 3) lit = r.pix;
    // of the core, the half farthest from the sheet in CIELAB (the piece itself, not its shadow or its blend with the sheet), then its median
    var sh = seg.sheet, far = lit.map(function (q) { var a = seg.L[q] - sh[0], b2 = seg.A[q] - sh[1], c2 = seg.B[q] - sh[2]; return [a * a + b2 * b2 + c2 * c2, q]; })
      .sort(function (x, y) { return y[0] - x[0]; }).slice(0, Math.max(3, Math.ceil(lit.length / 2)));
    var Lc = far.map(function (f) { return seg.L[f[1]]; });
    far.forEach(function (f) { As.push(seg.A[f[1]]); Bs.push(seg.B[f[1]]); });
    var colour = [median(Lc), median(As), median(Bs)];
    return { x: mx, y: my, len: len, wid: wid, area: area, fill: area / (len * wid), holes: holes, holeFrac: holePx * mmPerPx * mmPerPx / area, mask: mask, shd: shd, colour: colour };
  }

  // THE PALETTE AS SEEN: each colour lit from above at a few strengths (a lit top face is about 0.85-1 of the colour); trans ones over white.
  function palette(colours) {
    var out = [];
    Object.keys(colours).forEach(function (id) {
      var c = colours[id], hex = c[1], t = c[2], rgb = [0, 2, 4].map(function (k) { return parseInt(hex.substr(k, 2), K.hex); });
      if (+id < 0) return;
      K.lit.forEach(function (k) {
        var v = rgb.map(function (x) { return Math.round(t ? K.byte * K.transSheet + x * (1 - K.transSheet) * k : x * k); });
        out.push({ id: +id, lab: lab(v[0], v[1], v[2]), use: c[3] });
      });
    });
    return out;
  }
  // nearest colours, best first: [[id, distance]]; `allowed` (a Set of ids) narrows the palette, e.g. to a part's known colours
  function colourOf(m, pal, allowed) {
    // (A COLOUR FEW PARTS ARE MADE IN IS A LESS LIKELY READING, owner photos of 42218, 31 Dec: red read as Modulex Red, yellow as Clikits
    // Yellow: K.colourPrior for each e-fold fewer parts than the commonest colour, tools/lego-data.js colors.json's count; none when not counted)
    var top = 0; pal.forEach(function (p) { if (p.use > top) top = p.use; });
    var best = {};
    pal.forEach(function (p) { if (allowed && !allowed.has(p.id)) return;
      var dl = (m.colour[0] - p.lab[0]) * K.lightnessWeight, da = m.colour[1] - p.lab[1], db = m.colour[2] - p.lab[2], d = Math.sqrt(dl * dl + da * da + db * db) + (top && p.use != null ? K.colourPrior * Math.log(top / Math.max(1, p.use)) : 0);
      if (!(p.id in best) || d < best[p.id]) best[p.id] = d; });
    return Object.keys(best).map(function (k) { return [+k, best[k]]; }).sort(function (a, b) { return a[1] - b[1]; });
  }

  // 5. THE PART: references are measures of known parts ({part, ...measure}); size gates, then shape.
  function picDist(a, b) {
    var best = Infinity;
    for (var f = 0; f < 4; f++) { var s = 0;
      for (var y = 0; y < G; y++) for (var x = 0; x < G; x++) {
        var xx = f & 1 ? G - 1 - x : x, yy = f & 2 ? G - 1 - y : y, i = y * G + x, j = yy * G + xx;
        var dm = a.mask[i] - b.mask[j], ds = a.shd[i] - b.shd[j]; s += dm * dm + K.shadeWeight * ds * ds; }
      if (s < best) best = s; }
    return Math.sqrt(best / (G * G));
  }
  // A BEAM'S HOLES ALONG ITS AXIS (owner photos of 42218, 31 Dec: the holes, half lit, are rarely whole round spots): in a beam-shaped piece
  // (K.bhWid mm wide, at least twice as long), the lightness along its middle line (K.bhStrip mm either side) dips at each hole; dips K.bhDip
  // under the line's own lightness, 8 mm apart within K.carvePitch, counted in the longest such run; 0 where none
  function beamHoles(seg, r, mmPerPx) {
    var w = seg.w, n = r.pix.length, mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0, i, p;
    for (i = 0; i < n; i++) { p = r.pix[i]; mx += p % w; my += (p - p % w) / w; } mx /= n; my /= n;
    for (i = 0; i < n; i++) { p = r.pix[i]; var dx = p % w - mx, dy = (p - p % w) / w - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    var th = 0.5 * Math.atan2(2 * sxy, sxx - syy), c = Math.cos(th), s = Math.sin(th), u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (i = 0; i < n; i++) { p = r.pix[i]; var ex = p % w - mx, ey = (p - p % w) / w - my, u = ex * c + ey * s, v = -ex * s + ey * c; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    var len = (u1 - u0) * mmPerPx, wid = (v1 - v0) * mmPerPx; if (wid < K.bhWid[0] || wid > K.bhWid[1] || len < 2 * wid) return 0;
    var vc = (v0 + v1) / 2, half = K.bhStrip / mmPerPx, step = K.bhStep / mmPerPx, prof = [];
    for (var u = u0; u <= u1; u += step) { var sum = 0, k = 0; for (var v = vc - half; v <= vc + half; v += 1) { var X = Math.round(mx + u * c - v * s), Y = Math.round(my + u * s + v * c); if (X >= 0 && Y >= 0 && X < w && Y < seg.h) { sum += seg.L[Y * w + X]; k++; } } prof.push(k ? sum / k : 0); }
    var base = pct(prof, K.bhBase), dips = [];
    for (i = 1; i < prof.length - 1; i++) if (prof[i] <= prof[i - 1] && prof[i] <= prof[i + 1] && base - prof[i] > K.bhDip && !(dips.length && (i - dips[dips.length - 1]) * K.bhStep < K.studMm / 2)) dips.push(i);
    var best = dips.length ? 1 : 0, run = 1;
    for (i = 1; i < dips.length; i++) { var g = (dips[i] - dips[i - 1]) * K.bhStep; if (Math.abs(g / K.studMm - 1) <= K.carvePitch) { run++; if (run > best) best = run; } else run = 1; }
    return best;
  }
  function partOf(m, refs, k) {
    var out = [];
    for (var i = 0; i < refs.length; i++) { var r = refs[i];
      // (A ROUND PART SEEN AT A SLANT, owner photos of 42218, 1 Jan: tyres lying tilted read 27 x 17-21 mm, their references a 27.6 mm ring, and
      // no part was taken; a round part's length is its diameter however it lies, its width shrinks with the tilt, down to K.slantMin of it)
      var dl = Math.log(m.len / r.len), dw = Math.log(m.wid / r.wid); if (r.wid >= K.roundRef * r.len && m.wid < r.wid && m.wid >= K.slantMin * m.len) dw = Math.max(dw, Math.min(0, dl));
      if (Math.abs(dl) > K.sizeGate[0] || Math.abs(dw) > K.sizeGate[1]) continue;
      var W = K.weights, d = W.len * Math.abs(dl) + W.wid * Math.abs(dw) + W.fill * Math.abs(m.fill - r.fill) + W.holes * Math.abs(m.holes - r.holes) + W.pic * picDist(m, r);
      out.push([r.part, d]); }
    out.sort(function (a, b) { return a[1] - b[1]; });
    var seen = {}, res = []; for (i = 0; i < out.length && res.length < (k || 5); i++) if (!seen[out[i][0]]) { seen[out[i][0]] = 1; res.push(out[i]); }
    return res;
  }
  // PART AND COLOUR TOGETHER: among the nearest parts, each with only the colours it has ever come in (`coloursOf(part)` -> ids, from the
  // public inventories, commonest first; none known = any colour), the pair with the least shape distance plus colour distance (ΔE / 12)
  // plus a small cost for a rarer colour of that part (log of its rank) wins.
  function decide(m, parts, pal, coloursOf) {
    var best = null;
    parts.forEach(function (p) { var ids = coloursOf ? coloursOf(p[0]) : null, cs = colourOf(m, pal, ids && ids.length ? new Set(ids) : null);
      cs.forEach(function (c) { var rank = ids && ids.length ? ids.indexOf(c[0]) : 0, d = p[1] + c[1] / K.colourPerShape + K.rareColour * Math.log(1 + Math.max(0, rank));
        if (!best || d < best.d) best = { part: p[0], color: c[0], d: d, colorDist: c[1] }; }); });
    return best;
  }
  // AGAIN, KNOWING THE SET (given by the person, or worked out): only the set's parts, each in only its colours in the set.
  function again(found, refs, pal, inv, gap) {
    // a printed part (…pr0001, …pat01) has its plain part's shape: the plain part's references stand in for it, under the printed id
    var cols = {}, plain = {}; inv.p.forEach(function (r) { (cols[r[0]] = cols[r[0]] || []).push(r[1]); plain[plainOf(r[0])] = r[0]; });
    var mine = []; refs.forEach(function (r) { if (r.part in cols) mine.push(r); else if (r.part in plain && !(plain[r.part] in cols && refs.some(function (q) { return q.part === plain[r.part]; }))) mine.push(Object.assign({}, r, { part: plain[r.part] })); });
    var out = found.map(function (f) { var c = partOf(f.m, mine, 5), j = decide(f.m, c, pal, function (p) { return cols[p]; });
      // A STRAY (a piece that is not the set's, in a mixed pile): its nearest part in the whole library is not the set's, and every part of the
      // set is farther than that by K.strayGap: it is left out, never counted as one of the set's pieces (so it cannot stand in for a missing one)
      var lib = f.parts && f.parts[0], inSet = lib && (lib[0] in cols || plainOf(lib[0]) in plain);
      if (lib && !inSet && (!c.length || c[0][1] - lib[1] > (gap || K.strayGap))) return Object.assign({}, f, { part: null, color: null, stray: true });
      return Object.assign({}, f, j ? { part: j.part, color: j.color, alts: K.settleCands > 5 ? partOf(f.m, mine, K.settleCands) : c } : {}); });
    return settle(out, inv);
  }
  // A LOOK-ALIKE OVER ITS COUNT (a plate read as the tile of its footprint, the commonest wrong count): within one photo, where more of a part
  // and colour are read than the set holds, the piece of it nearest one of its look-alikes that the photo has too few of is read as that one
  // instead, while its shape distance to it is within K.settleGap of its best. Only look-alikes (the piece's own candidates) and only in the
  // colour it was read in; a part the set holds no more of is never made up, so a missing piece stays missing.
  function settle(list, inv) {
    var need = {}; inv.p.forEach(function (r) { var k = r[0] + '|' + r[1]; need[k] = (need[k] || 0) + r[2]; });
    var have = {}; list.forEach(function (f) { if (f.part != null) { var k = f.part + '|' + f.color; have[k] = (have[k] || 0) + 1; } });
    for (var moved = true; moved;) { moved = false; var best = null;
      list.forEach(function (f, i) { if (f.part == null || !f.alts) return; var k = f.part + '|' + f.color; if ((have[k] || 0) <= (need[k] || 0)) return;
        var d0 = f.alts.length ? f.alts[0][1] : 0; f.alts.forEach(function (a) { var q = a[0] + '|' + f.color, gap = a[1] - d0;
          if (a[0] !== f.part && (have[q] || 0) < (need[q] || 0) && gap <= K.settleGap && (!best || gap < best.gap)) best = { i: i, q: q, part: a[0], gap: gap, k: k }; }); });
      if (best) { list[best.i] = Object.assign({}, list[best.i], { part: best.part }); have[best.k]--; have[best.q] = (have[best.q] || 0) + 1; moved = true; } }
    return list;
  }
  // A whole photo: every piece with its best part and colour.
  function recognise(img, mmPerPx, refs, pal, opt) {
    opt = opt || {};
    var seg = segment(img, Object.assign({ split: true }, opt, { mmPerPx: mmPerPx }, opt.sheet && opt.sheet.within ? { within: opt.sheet.within } : {}));
    var found = seg.regions.filter(function (r) { return !opt.sheet || r.pix.length < opt.sheet.area / 4; }).map(function (r) { var m = measure(seg, r, mmPerPx), p = partOf(m, refs, 5), c = colourOf(m, pal), j = decide(m, p, pal, opt.coloursOf);
      return { x: m.x, y: m.y, part: j ? j.part : null, parts: p, color: j ? j.color : (c.length ? c[0][0] : null), colors: c.slice(0, 3), m: m }; });
    found.textured = seg.textured; return found;
  }
  // REFERENCES AS DATA (tools/lego-refs.js writes them, the page reads them): sorted into size bins (log length x log width), so a piece
  // needs only the bins near its own size; the small picture is packed 4 bits a value (mask high, shading low), base64.
  function binOf(len, wid) { return Math.round(Math.log(len) / K.bin) + '_' + Math.round(Math.log(wid) / K.bin); }
  function binsNear(m) { var out = [], a = Math.round(Math.log(m.len) / K.bin), b = Math.round(Math.log(m.wid) / K.bin), ra = Math.ceil(K.sizeGate[0] / K.bin), rb = Math.ceil(K.sizeGate[1] / K.bin);
    for (var i = -ra; i <= ra; i++) for (var j = -rb; j <= rb; j++) out.push((a + i) + '_' + (b + j)); return out; }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  var HEX = '0123456789abcdef'; // one symbol a packed value (K.levels below sixteen)
  var NB = K.nibble, SX = K.sextet, BY = NB + NB, LO = (1 << NB) - 1, S6 = (1 << SX) - 1;
  function pack(part, m) {
    var bytes = [], i; for (i = 0; i < G * G; i++) bytes.push((Math.round(m.mask[i] * K.levels) << NB) | Math.round((m.shd[i] + 1) / 2 * K.levels));
    // PACKED TIGHT (28 Dec, the download caps: tools/lego-refs.js budget): the mask one hex digit a cell, then the shade one a cell only where the
    // mask is not empty (an empty cell's shade is the middle level, as it always packed); one symbol a value packs far smaller than base64 bytes
    var ms = '', ss = ''; for (i = 0; i < G * G; i++) { ms += HEX[bytes[i] >> NB]; if (bytes[i] >> NB) ss += HEX[bytes[i] & LO]; }
    var q = function (x) { return Math.round(x * K.sizeDp) / K.sizeDp; };
    return [part, q(m.len), q(m.wid), q(m.fill), m.holes, ms, ss];
  }
  function unpack(r) {
    var s = r[5], bytes = [], i;
    if (r.length > 6) { var mid = Math.round(K.levels / 2), k = 0; for (i = 0; i < G * G; i++) { var mk = HEX.indexOf(s[i]); bytes.push(mk << NB | (mk ? HEX.indexOf(r[6][k++]) : mid)); } }
    else for (i = 0; i < s.length; i += 4) { var n = (B64.indexOf(s[i]) << SX * 3) | (B64.indexOf(s[i + 1]) << SX + SX) | (B64.indexOf(s[i + 2]) << SX) | B64.indexOf(s[i + 3]);
      bytes.push(n >> BY + BY & K.byte, n >> BY & K.byte, n & K.byte); }
    var mask = new Float32Array(G * G), shd = new Float32Array(G * G);
    for (i = 0; i < G * G; i++) { mask[i] = (bytes[i] >> NB) / K.levels; shd[i] = (bytes[i] & LO) / K.levels * 2 - 1; }
    return { part: r[0], len: r[1], wid: r[2], fill: r[3], holes: r[4], mask: mask, shd: shd };
  }
  // THE SCALE FROM THE BOX (owner: the same known transparent box every time): its walls are long straight faint lines, so the outermost
  // rows and columns where at least K.wallShare of the pixels differ from the sheet are its inner edges; the box's stated inner size over
  // their spacing is millimetres a pixel. boxMm: [long side, short side] (a fact only the owner can give). Null when no walls are found.
  function scaleFromBox(img, boxMm, why) {
    var seg = segment(img, { minPx: 1 }), w = seg.w, h = seg.h, col = new Float32Array(w), row = new Float32Array(h), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (seg.label[y * w + x] >= 0) { col[x]++; row[y]++; }
    var edge = function (a, n, len) { var lo = -1, hi = -1; for (var i = 0; i < n; i++) if (a[i] >= K.wallShare * len) { if (lo < 0) lo = i; hi = i; } return [lo, hi]; };
    var cx = edge(col, w, h), ry = edge(row, h, w); if (cx[0] < 0 || ry[0] < 0 || cx[1] - cx[0] < 2 || ry[1] - ry[0] < 2) return null;
    // (a wall on the photo's own edge is not seen: the box runs off the photo, or the rows are full of the table to the edge, so no size;
    // 29 Dec, tools/lego-edges.js: 6 of 60 sheet photos read as the box so, every one with a side on the edge)
    if (cx[0] <= 0 || ry[0] <= 0 || cx[1] >= w - 1 || ry[1] >= h - 1) return null;
    var pw = cx[1] - cx[0], ph = ry[1] - ry[0], big = Math.max(pw, ph), small = Math.min(pw, ph);
    // (not the recommended box unless its walls make the box's own shape: rows full of anything else, a pile or another box, are not walls)
    if (Math.abs(big / small / (boxMm[0] / boxMm[1]) - 1) > K.boxAspectTol) return null;
    // (the share the walls must span: sure.json's box.share as the data workflow measured it, passed in why.boxShare, else K.boxShare; why.share says it)
    var share = Math.min(pw / w, ph / h), need = why && why.boxShare != null ? why.boxShare : K.boxShare; if (why) why.share = share;
    if (share < need) return null;
    // THE WALLS ARE CLEAR (29 Dec, tools/lego-pile.js: a cardboard box on a blanket was read as this box, 39% out): through clear walls and a
    // clear floor the same table shows inside the walls as round the photo's edge; an opaque box shows its own floor inside and what it stands
    // on outside. The medians of a ring just inside the walls and of the photo's border must be within K.boxClear (why.clear says how far)
    var ins = [], bor = [], L = seg.L, A = seg.A, B = seg.B, gx = Math.max(1, Math.round(pw * K.boxRing)), gy = Math.max(1, Math.round(ph * K.boxRing));
    for (x = cx[0] + gx; x <= cx[1] - gx; x += 2) ins.push((ry[0] + gy) * w + x, (ry[1] - gy) * w + x); for (y = ry[0] + gy; y <= ry[1] - gy; y += 2) ins.push(y * w + cx[0] + gx, y * w + cx[1] - gx);
    for (x = 0; x < w; x += 2) bor.push(x, (h - 1) * w + x); for (y = 0; y < h; y += 2) bor.push(y * w, y * w + w - 1);
    var md = function (ix) { return [L, A, B].map(function (C) { return median(ix.map(function (i) { return C[i]; })); }); }, a = md(ins), b = md(bor), clear = Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
    if (why) why.clear = clear; if (clear > K.boxClear) return null;
    return { mmPerPx: (boxMm[0] / big + boxMm[1] / small) / 2, rect: [cx[0], ry[0], cx[1], ry[1]] };
  }
  // THE RULERS a photo can carry, inner sizes as published, long side first: the recommended box, and a white A4 sheet as the fallback.
  // (the box by its outer rim: seen from above, the outermost rows and columns scaleFromBox finds are the rim's, not the floor's; 29 Dec,
  // tools/lego-pile.js --kind clear: dividing the inner size by them read the scale 17% fine)
  var RULERS = { rub9: K.rub9Out, a4: K.a4 };
  // THE SCALE FROM A WHITE SHEET on a darker surface: the photo's edge is the surface, so the sheet (pieces and all) is the largest
  // region that differs from it; its long and short sides along its own axes (a turned sheet still measures) over the sheet's size.
  // Null when no region spans a third of the photo.
  function scaleFromSheet(img, sheetMm) {
    sheetMm = sheetMm || K.a4;
    var seg = segment(img, { minPx: 1 }), big = seg.regions.sort(function (x, y) { return y.pix.length - x.pix.length; })[0];
    if (!big || big.pix.length < seg.w * seg.h / 3) return null;
    var m = measure(seg, big, 1);
    // the sheet itself (pieces on it included, since they differ from the table too), with its holes filled, for recognise's opt.sheet
    var within = new Uint8Array(seg.w * seg.h); big.pix.forEach(function (p) { within[p] = 1; });
    for (var y = big.y0; y <= big.y1; y++) { var a = -1, b = -1; for (var x = big.x0; x <= big.x1; x++) if (within[y * seg.w + x]) { if (a < 0) a = x; b = x; }
      for (x = a; a >= 0 && x <= b; x++) within[y * seg.w + x] = 1; }
    // THE SHEET'S FOUR CORNERS (owner, 27 Dec: photos taken at an angle): the region's extremes along the two diagonals, for flatten
    var w = seg.w, c = [null, null, null, null], e = [Infinity, -Infinity, -Infinity, Infinity];
    big.pix.forEach(function (p) { var x = p % w, y = (p - x) / w, a = x + y, b = x - y;
      if (a < e[0]) { e[0] = a; c[0] = [x, y]; } if (b > e[1]) { e[1] = b; c[1] = [x, y]; } if (a > e[2]) { e[2] = a; c[2] = [x, y]; } if (b < e[3]) { e[3] = b; c[3] = [x, y]; } });
    // (a sheet whose corners reach the photo's edge is cut off or has run into what is round it, a pale box wall: its size is not the sheet's)
    if (c.filter(function (q) { return q[0] <= 0 || q[1] <= 0 || q[0] >= seg.w - 1 || q[1] >= seg.h - 1; }).length > K.sheetEdgeCorners) return null;
    return { mmPerPx: (sheetMm[0] / m.len + sheetMm[1] / m.wid) / 2, sides: [m.len, m.wid], within: within, area: big.pix.length, corners: c, sheetMm: sheetMm };
  }
  // THE SHEET BY ITS STRAIGHT EDGES (owner photo, 28 Dec: the sheet inside a box, a pale wall beside it nearly its colour, light falling off
  // across it): grow the paper from its whitest even patch while neighbours differ only a little (K.edgeStep), take the grown region's outer
  // boundary (pieces on it are holes, not edges), fit straight lines to it, keep the four that make an A4 seen at an angle with the most of the
  // boundary on them, and refuse them when much of the paper falls outside (K.edgeOutside). Corners in the photo's pixels, for flatten.
  function scaleFromSheetEdges(img, sheetMm, why) {
    sheetMm = sheetMm || K.a4;
    var S = Math.max(1, Math.round(Math.max(img.w, img.h) / K.edgeSide)), w = Math.floor(img.w / S), h = Math.floor(img.h / S), ch = img.ch || 4, C = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)], x, y, i, k;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) for (var c = 0; c < 3; c++) { var t = 0; for (var dy = 0; dy < S; dy++) for (var dx = 0; dx < S; dx++) t += img.data[((y * S + dy) * img.w + x * S + dx) * ch + c]; C[c][y * w + x] = t / (S * S); }
    var R = K.edgeStep, pad = Math.ceil(R / 2) + 1, seed = -1, bv = -Infinity;
    for (y = pad; y < h - pad; y += 2) for (x = pad; x < w - pad; x += 2) { i = y * w + x; var mn = Math.min(C[0][i], C[1][i], C[2][i]); if (Math.max(C[0][i], C[1][i], C[2][i]) - mn > K.edgeGrey) continue;
      var vr = 0; for (var oy = -R / 2; oy <= R / 2; oy++) for (var ox = -R / 2; ox <= R / 2; ox++) vr = Math.max(vr, Math.abs(C[1][i + oy * w + ox] - C[1][i])); if (mn - 3 * vr > bv) { bv = mn - 3 * vr; seed = i; } }
    if (seed < 0) return null;
    var inR = new Uint8Array(w * h), out = new Uint8Array(w * h), st = [seed], nb = function (p) { var px = p % w, py = (p - px) / w; return [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, py > 0 ? p - w : -1, py < h - 1 ? p + w : -1]; };
    var step = function (a, b) { return Math.max(Math.abs(C[0][a] - C[0][b]), Math.abs(C[1][a] - C[1][b]), Math.abs(C[2][a] - C[2][b])); };
    inR[seed] = 1; while (st.length) { var p = st.pop(); nb(p).forEach(function (q) { if (q >= 0 && !inR[q] && step(p, q) < R) { inR[q] = 1; st.push(q); } }); }
    for (x = 0; x < w; x++) [x, (h - 1) * w + x].forEach(function (q) { if (!inR[q] && !out[q]) { out[q] = 1; st.push(q); } });
    for (y = 0; y < h; y++) [y * w, y * w + w - 1].forEach(function (q) { if (!inR[q] && !out[q]) { out[q] = 1; st.push(q); } });
    while (st.length) nb(st.pop()).forEach(function (q) { if (q >= 0 && !inR[q] && !out[q]) { out[q] = 1; st.push(q); } });
    var B = []; for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (inR[i] && (out[i - 1] || out[i + 1] || out[i - w] || out[i + w])) B.push([x, y]); }
    var seedR = seed + 1, rnd = function () { seedR = seedR * K.lcgA % K.lcgM; return seedR / K.lcgM; }, near = K.edgeNear, lines = [], Q = B.slice(), minIn = K.edgeMinIn;
    var ransac = function (P) { var best = null; for (var t = 0; t < K.edgeTries; t++) { var a = P[Math.floor(rnd() * P.length)], b = P[Math.floor(rnd() * P.length)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < K.edgePair) continue;
      var nx = (a[1] - b[1]) / L, ny = (b[0] - a[0]) / L, cc = nx * a[0] + ny * a[1], n = 0; for (var j = 0; j < P.length; j++) if (Math.abs(nx * P[j][0] + ny * P[j][1] - cc) < near) n++; if (!best || n > best.n) best = { nx: nx, ny: ny, c: cc, n: n }; } return best; };
    for (k = 0; k < 8 && Q.length > minIn; k++) { var l = ransac(Q); if (!l || l.n < minIn) break; lines.push(l); Q = Q.filter(function (q) { return Math.abs(l.nx * q[0] + l.ny * q[1] - l.c) >= near; }); }
    var X = function (a, b) { var d = a.nx * b.ny - a.ny * b.nx; return Math.abs(d) < K.edgeParallel ? null : [(a.c * b.ny - b.c * a.ny) / d, (a.nx * b.c - b.nx * a.c) / d]; };
    var A4 = sheetMm[0] / sheetMm[1], best = null, n = lines.length, par = function (a, b) { return Math.abs(lines[a].nx * lines[b].nx + lines[a].ny * lines[b].ny) >= K.edgeOpposite; };
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) if (par(a, b)) for (var c2 = 0; c2 < n; c2++) for (var e = c2 + 1; e < n; e++) { if (c2 === a || c2 === b || e === a || e === b || !par(c2, e)) continue;
      var q = [X(lines[a], lines[c2]), X(lines[c2], lines[b]), X(lines[b], lines[e]), X(lines[e], lines[a])]; if (q.some(function (z) { return !z; })) continue;
      var D = function (u, v) { return Math.hypot(u[0] - v[0], u[1] - v[1]); }, s1 = (D(q[0], q[1]) + D(q[2], q[3])) / 2, s2 = (D(q[1], q[2]) + D(q[3], q[0])) / 2;
      if (Math.abs(Math.max(s1, s2) / Math.min(s1, s2) / A4 - 1) > K.edgeAspect) continue;
      var sc = lines[a].n + lines[b].n + lines[c2].n + lines[e].n; if (!best || sc > best.sc) best = { sc: sc, q: q }; }
    if (!best) return null;
    var cx = 0, cy = 0; best.q.forEach(function (z) { cx += z[0] / 4; cy += z[1] / 4; }); var qq = best.q.sort(function (u, v) { return Math.atan2(u[1] - cy, u[0] - cx) - Math.atan2(v[1] - cy, v[0] - cx); });
    var inside = function (px, py) { var sg = 0; for (var m = 0; m < 4; m++) { var u = qq[m], v = qq[(m + 1) % 4], cr = (v[0] - u[0]) * (py - u[1]) - (v[1] - u[1]) * (px - u[0]); if (!sg) sg = Math.sign(cr); else if (cr && Math.sign(cr) !== sg) return false; } return true; };
    var rin = 0, rall = 0; for (i = 0; i < w * h; i++) if (inR[i]) { rall++; if (inside(i % w, (i - i % w) / w)) rin++; }
    // (the gate: sure.json's edges.outside as the data workflow measured it, passed in why.gate, else K.edgeOutside; why.outside says the share)
    // EACH SIDE TRACED BY THE PAPER'S OWN BOUNDARY (the second test, 28 Dec): a quad laid across a pile, or onto a pale wall, has a side where
    // no paper edge runs; the share of each side's length within K.edgeNear of a boundary point, the least of the four, must reach K.edgeSides
    var sides = Math.min.apply(null, qq.map(function (u, m) { var v = qq[(m + 1) % 4], L = Math.hypot(v[0] - u[0], v[1] - u[1]), nx = (u[1] - v[1]) / L, ny = (v[0] - u[0]) / L, cc = nx * u[0] + ny * u[1], hit = new Uint8Array(Math.ceil(L) + 1);
      B.forEach(function (b) { if (Math.abs(nx * b[0] + ny * b[1] - cc) < near) { var t = ((b[0] - u[0]) * (v[0] - u[0]) + (b[1] - u[1]) * (v[1] - u[1])) / L; if (t >= 0 && t <= L) hit[Math.round(t)] = 1; } });
      var sum = 0; for (var j = 0; j < hit.length; j++) sum += hit[j]; return sum / hit.length; }));
    var sideGate = why && why.sidesGate != null ? why.sidesGate : K.edgeSides; if (why) why.sides = sides;
    var gate = why && why.gate != null ? why.gate : K.edgeOutside; if (why) why.outside = rall ? 1 - rin / rall : 1;
    if (!rall || 1 - rin / rall > gate || sides < sideGate) return null;
    var corners = qq.map(function (z) { return [(z[0] + 0.5) * S, (z[1] + 0.5) * S]; }), Ls = [0, 1, 2, 3].map(function (m) { return Math.hypot(corners[(m + 1) % 4][0] - corners[m][0], corners[(m + 1) % 4][1] - corners[m][1]); });
    var lg = Ls[0] + Ls[2] >= Ls[1] + Ls[3];
    // (how light the paper is: the median of its grown region's three channels, 0-255; js/lego-check.js asks the pieces to bear out a dim one)
    var lv = []; for (i = 0; i < w * h; i += 7) if (inR[i]) lv.push((C[0][i] + C[1][i] + C[2][i]) / 3); lv.sort(function (a, b) { return a - b; });
    if (why) why.light = lv[lv.length >> 1];
    return { light: lv[lv.length >> 1], mmPerPx: (sheetMm[0] / ((lg ? Ls[0] + Ls[2] : Ls[1] + Ls[3]) / 2) + sheetMm[1] / ((lg ? Ls[1] + Ls[3] : Ls[0] + Ls[2]) / 2)) / 2, corners: corners, sheetMm: sheetMm, edges: true };
  }
  // THE HOMOGRAPHY taking four points src to four points dst (each [[x, y] x4]): the 3x3 matrix (h33 = 1) by solving the 8 linear equations
  function homography(src, dst) {
    var A = [], i, j, k;
    for (i = 0; i < 4; i++) { var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]); A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
    for (i = 0; i < 8; i++) { var piv = i; for (j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[piv][i])) piv = j;
      var t = A[i]; A[i] = A[piv]; A[piv] = t; if (Math.abs(A[i][i]) < 1e-12) return null;
      for (j = 0; j < 8; j++) if (j !== i) { var f = A[j][i] / A[i][i]; for (k = i; k < 9; k++) A[j][k] -= f * A[i][k]; } }
    var h = []; for (i = 0; i < 8; i++) h.push(A[i][8] / A[i][i]); h.push(1); return h;
  }
  // A PHOTO OF THE SHEET TAKEN AT AN ANGLE, MADE FLAT (owner, 27 Dec): the sheet's four corners (scaleFromSheet) mapped onto the sheet's own
  // 297 x 210 mm at one scale, so every piece on it is its true size wherever it lies; the scale keeps the photo's resolution (the sheet's
  // longest side in pixels). Null when the corners do not make a sheet (fewer than four, or a side under a tenth of another).
  function flatten(img, sc) {
    var c = sc && sc.corners; if (!c || c.some(function (p) { return !p; })) return null;
    var L = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, top = L(c[0], c[1]), right = L(c[1], c[2]), bottom = L(c[2], c[3]), left = L(c[3], c[0]);
    var long = Math.max(top, right, bottom, left), short = Math.min(top, right, bottom, left); if (short < long / 10) return null;
    var S = sc.sheetMm || K.a4, wide = top + bottom >= left + right, mm = wide ? [S[0], S[1]] : [S[1], S[0]], k = Math.max(S[0], S[1]) / long;
    var W = Math.round(mm[0] / k), H = Math.round(mm[1] / k), h = homography([[0, 0], [W - 1, 0], [W - 1, H - 1], [0, H - 1]], c); if (!h) return null;
    var ch = img.ch || 4, out = new Uint8ClampedArray(W * H * 4), d = img.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var z = h[6] * x + h[7] * y + h[8], sx = (h[0] * x + h[1] * y + h[2]) / z, sy = (h[3] * x + h[4] * y + h[5]) / z;
      var x0 = Math.floor(sx), y0 = Math.floor(sy), o = (y * W + x) * 4; if (x0 < 0 || y0 < 0 || x0 >= img.w - 1 || y0 >= img.h - 1) { out[o] = out[o + 1] = out[o + 2] = out[o + 3] = K.byte; continue; }
      var fx = sx - x0, fy = sy - y0, i00 = (y0 * img.w + x0) * ch, i10 = i00 + ch, i01 = i00 + img.w * ch, i11 = i01 + ch;
      for (var q = 0; q < 3; q++) out[o + q] = (d[i00 + q] * (1 - fx) + d[i10 + q] * fx) * (1 - fy) + (d[i01 + q] * (1 - fx) + d[i11 + q] * fx) * fy; out[o + 3] = K.byte; }
    // the sheet's own edge (a corner found a pixel or two off lets the table show there) is cut away: K.flatEdgeMm each side
    var m = Math.round(K.flatEdgeMm / k), w2 = W - 2 * m, h2 = H - 2 * m, cut = new Uint8ClampedArray(w2 * h2 * 4);
    for (y = 0; y < h2; y++) cut.set(out.subarray(((y + m) * W + m) * 4, ((y + m) * W + m + w2) * 4), y * w2 * 4);
    return { img: { w: w2, h: h2, data: cut, ch: 4 }, mmPerPx: k };
  }
  // THE SCALE FROM THE PIECES THEMSELVES (owner 26 Dec: any surface, the set's own box, no ruler in the photo): every piece measured in
  // pixels; LEGO parts come in known sizes (the references: tools/lego-refs.js, from LDraw), so the millimetres a pixel is the one that
  // makes the most pieces look most like a known part, shape included (the stud pattern tells a 1 x 2 from a 2 x 4 twice the size).
  // refs: the set's parts when it is typed, else the whole library. The shape distance does not depend on the scale, so it is worked out
  // once a pair; a coarse sweep of half a size bin, then eighths of it around the best. Null with fewer than K.scaleMin pieces matched.
  function scaleFromPieces(img, refs, opt) {
    opt = opt || {};
    var seg = segment(img, { mmPerPx: K.mmPerPx, within: opt.within, split: true, dark: true }), W = K.weights, miss = W.len * K.sizeGate[0] + W.wid * K.sizeGate[1] + W.fill + W.pic;
    var ms = seg.regions.filter(function (r) { return r.x0 > 0 && r.y0 > 0 && r.x1 < seg.w - 1 && r.y1 < seg.h - 1; }).map(function (r) { return measure(seg, r, 1); });
    // what the photo is, for borrowing a scale (js/lego-check.js scaleUse): its size, its surface's colour, how many pieces were found
    if (opt.seen) { opt.seen.w = seg.w; opt.seen.h = seg.h; opt.seen.surface = seg.sheet; opt.seen.of = ms.length; opt.seen.textured = seg.textured; }
    if (ms.length < K.scaleMin) return null;
    var RL = new Float32Array(refs.length), RW = new Float32Array(refs.length), pic = ms.map(function () { return new Float32Array(refs.length).fill(-1); });
    refs.forEach(function (r, j) { RL[j] = Math.log(r.len); RW[j] = Math.log(r.wid); });
    // (FRAGMENTS LEFT OUT, owner photos of 42218, 30 Dec: at a scale nine times too coarse the photo's thousands of specks became piece-sized
    //  and each matched some part, so the coarse scale won; at each scale tried, a region smaller than K.scalePieceMm2 is a fragment there,
    //  not scored; the scale is the one whose piece-sized regions fit parts best on average, with at least K.scaleMin of them)
    function score(s) { var tot = 0, n = 0, cnt = 0, ls = Math.log(s), s2 = s * s;
      ms.forEach(function (m, i) { if (K.scaleFrag && m.area * s2 < K.scalePieceMm2) return; cnt++; var best = miss, ml = Math.log(m.len) + ls, mw = Math.log(m.wid) + ls, P = pic[i];
        for (var j = 0; j < refs.length; j++) { var dl = ml - RL[j], dw = mw - RW[j]; if (dl > K.sizeGate[0] || dl < -K.sizeGate[0] || dw > K.sizeGate[1] || dw < -K.sizeGate[1]) continue;
          var d = W.len * Math.abs(dl) + W.wid * Math.abs(dw) + W.fill * Math.abs(m.fill - refs[j].fill); if (d >= best) continue;
          if (P[j] < 0) P[j] = picDist(m, refs[j]); d += W.pic * P[j]; if (d < best) best = d; }
        tot += best; if (best < miss) n++; });
      return { s: s, cost: K.scaleFrag ? (cnt >= K.scaleMin ? tot / cnt : miss) : tot, n: n }; }
    var step = K.bin / 2, best = null, x, c, coarse = [];
    // (the scales a photo of a pile can have: its long side spanning K.frameMm, a hand's width to a metre; owner photos, 30 Dec: unbounded, the
    //  pieces' best fit was a 3 m wide view at 1.5 mm a pixel)
    var side = Math.max(seg.w, seg.h), lo = Math.max(K.scaleRange[0], K.frameMm[0] / side), hi = Math.min(K.scaleRange[1], K.frameMm[1] / side);
    for (x = Math.log(lo); x <= Math.log(hi); x += step) { c = score(Math.exp(x)); coarse.push(c); if (!best || c.cost < best.cost) best = c; }
    var mid = Math.log(best.s);
    for (x = mid - step; x <= mid + step; x += step / K.scaleFine) { c = score(Math.exp(x)); if (c.cost < best.cost) best = c; }
    // HOW SURE THE SCALE IS: its sharpness, the cheapest scale more than a size gate away over the best (1: as good a scale elsewhere, flat,
    // e.g. twice as far with pieces half the size; a pattern's blobs fit any scale alike), and the share of what was found that matched a part
    var far = coarse.filter(function (q) { return Math.abs(Math.log(q.s / best.s)) > K.sizeGate[0]; }).reduce(function (a, q) { return Math.min(a, q.cost); }, Infinity);
    var sharp = best.cost > 0 ? far / best.cost : Infinity, share = best.n / ms.length;
    return best.n >= K.scaleMin ? { mmPerPx: best.s, matched: best.n, of: ms.length, sharp: sharp, share: share, textured: !!seg.textured, from: 'pieces' } : null;
  }
  // A PIECE AS ITS OWN RULER (owner, 29 Dec: the scale from the pieces, no sheet): a Technic beam's holes are one stud apart, 8 mm.
  // HOLES SEEN AS THEIR OWN SMALL ROUND REGIONS (tools/lego-pile.js, 29 Dec: a hole's shadowed inside is unlike the beam, so the segmenter
  // gives each its own region): round ones (filling about a circle's share of their box, K.holeRound) of like size, three or more in a straight,
  // evenly spaced row, the spacing about a hole's width over K.holeWide, are a beam's holes
  // HOLES SEEN THROUGH (owner photos, 30 Dec: a black beam on a cardboard floor shows the cardboard through its holes, so a hole is a small
  // patch of the surface walled in by a piece, not a region of its own): every patch of surface pixels that touches neither the photo's edge
  // nor more than K.seeMax pixels
  function seeThrough(seg) {
    var w = seg.w, h = seg.h, S = new Uint8Array(w * h), done = new Uint8Array(w * h), out = [], st = [], i;
    for (i = 0; i < w * h; i++) S[i] = seg.onSurface(i) ? 1 : 0;
    for (i = 0; i < w * h; i++) { if (!S[i] || done[i]) continue; var pix = [], x0 = w, y0 = h, x1 = 0, y1 = 0, cut = false; done[i] = 1; st.push(i);
      while (st.length) { var p = st.pop(), x = p % w, y = (p - x) / w; if (pix.length <= K.seeMax) pix.push(p); else cut = true;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (!x || !y || x === w - 1 || y === h - 1) cut = true;
        if (x > 0 && S[p - 1] && !done[p - 1]) { done[p - 1] = 1; st.push(p - 1); } if (x < w - 1 && S[p + 1] && !done[p + 1]) { done[p + 1] = 1; st.push(p + 1); }
        if (y > 0 && S[p - w] && !done[p - w]) { done[p - w] = 1; st.push(p - w); } if (y < h - 1 && S[p + w] && !done[p + w]) { done[p + w] = 1; st.push(p + w); } }
      if (!cut && pix.length >= K.seeMin) out.push({ pix: pix, x0: x0, y0: y0, x1: x1, y1: y1, see: true }); }
    return out;
  }
  // HOLES WALLED IN BY ONE PIECE (owner photos, 30 Dec: black beams on a white sheet inside a cardboard box, where the sheet is not the surface
  // the border shows): the pixels inside a region's box that are not the region and cannot reach the box's edge without crossing it
  // (HOLES GROWN OVER, owner photos of 42218, 31 Dec: on a textured floor each piece is grown back by the shadow ring's width, which closes a
  //  4.8 mm hole; the holes are looked for in the piece as found before that growing, seg.core, K.coreHoles)
  function enclosed(seg) {
    var out = [], lab = seg.label; if (!lab) return out;
    seg.regions.forEach(function (r, k) { var x0 = r.x0, y0 = r.y0, bw = r.x1 - x0 + 1, bh = r.y1 - y0 + 1; if (bw < 3 || bh < 3) return;
      var seen = new Uint8Array(bw * bh), st = [], i, x, y, me = function (j) { var q = (y0 + ((j / bw) | 0)) * seg.w + x0 + j % bw; return lab[q] === k && (!seg.core || seg.core[q]); };
      for (x = 0; x < bw; x++) [x, (bh - 1) * bw + x].forEach(function (j) { if (!seen[j] && !me(j)) { seen[j] = 1; st.push(j); } });
      for (y = 0; y < bh; y++) [y * bw, y * bw + bw - 1].forEach(function (j) { if (!seen[j] && !me(j)) { seen[j] = 1; st.push(j); } });
      var step = function (j, q) { if (!seen[q] && !me(q)) { seen[q] = 1; st.push(q); } };
      var fill = function () { while (st.length) { var j = st.pop(), jx = j % bw; if (jx > 0) step(j, j - 1); if (jx < bw - 1) step(j, j + 1); if (j >= bw) step(j, j - bw); if (j < (bh - 1) * bw) step(j, j + bw); } };
      fill();
      for (i = 0; i < bw * bh; i++) { if (seen[i] || me(i)) continue; var pix = [], hx0 = bw, hy0 = bh, hx1 = 0, hy1 = 0; seen[i] = 1; st.push(i);
        while (st.length) { var j = st.pop(), jx = j % bw, jy = (j - jx) / bw; pix.push((y0 + jy) * seg.w + x0 + jx); if (jx < hx0) hx0 = jx; if (jx > hx1) hx1 = jx; if (jy < hy0) hy0 = jy; if (jy > hy1) hy1 = jy;
          if (jx > 0) step(j, j - 1); if (jx < bw - 1) step(j, j + 1); if (j >= bw) step(j, j - bw); if (j < (bh - 1) * bw) step(j, j + bw); }
        if (pix.length >= K.seeMin && pix.length <= K.seeMax) out.push({ pix: pix, x0: x0 + hx0, y0: y0 + hy0, x1: x0 + hx1, y1: y0 + hy1, see: true }); } });
    return out;
  }
  // BEAMS OUT OF A CLUMP (owner photo a3eb3b85, 30 Dec: black beams touching black beams came out as one region 16-22 mm wide, where a beam
  // is 8): a row of holes K.studMm apart (holeChains) is one beam's axis; the band K.beamMm wide along it, half a pitch past each end hole,
  // is carved out of whatever region holds it as a piece of its own, and what is left of that region is found again (its parts apart).
  function carveBeams(seg, mmPerPx) {
    if (!K.carve) return seg.regions;
    var w = seg.w, lab = seg.label, rs = seg.regions.slice(), owner = new Int32Array(w * seg.h).fill(-1), chains = holeChains(seg, true), out = [];
    rs.forEach(function (r, k) { r.pix.forEach(function (p) { owner[p] = k; }); });
    var taken = new Uint8Array(w * seg.h);
    chains.forEach(function (c) { var g = c.g * mmPerPx; if (Math.abs(g / K.studMm - 1) > K.carvePitch) return;
      var a = c.row[0], b = c.row[c.row.length - 1], L0 = Math.hypot(b.x - a.x, b.y - a.y); if (!L0) return;
      var ux = (b.x - a.x) / L0, uy = (b.y - a.y) / L0, half = K.beamMm / 2 / mmPerPx, ext = c.g / 2, pix = [];
      var x0 = Math.floor(Math.min(a.x, b.x) - ext - half), x1 = Math.ceil(Math.max(a.x, b.x) + ext + half), y0 = Math.floor(Math.min(a.y, b.y) - ext - half), y1 = Math.ceil(Math.max(a.y, b.y) + ext + half);
      for (var y = Math.max(0, y0); y <= Math.min(seg.h - 1, y1); y++) for (var x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) { var i = y * w + x; if (owner[i] < 0 || taken[i]) continue;
        var dx = x - a.x, dy = y - a.y, s = dx * ux + dy * uy, n = -dx * uy + dy * ux; if (s >= -ext && s <= L0 + ext && Math.abs(n) <= half) pix.push(i); }
      if (pix.length < K.minPx) return; pix.forEach(function (i) { taken[i] = 1; }); out.push(pix); });
    if (!out.length) return rs;
    var rest = []; rs.forEach(function (r) { var left = r.pix.filter(function (p) { return !taken[p]; }); if (left.length === r.pix.length) { rest.push(r); return; }
      var S = new Set(left), seen = new Set(); left.forEach(function (p0) { if (seen.has(p0)) return; var pix = [], st = [p0]; seen.add(p0);
        while (st.length) { var p = st.pop(), px = p % w; pix.push(p); [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w].forEach(function (q) { if (S.has(q) && !seen.has(q)) { seen.add(q); st.push(q); } }); }
        var x0 = w, x1 = 0, y0 = seg.h, y1 = 0; pix.forEach(function (p) { var x = p % w, y = (p - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
        if (pix.length >= K.minPx && Math.min(x1 - x0 + 1, y1 - y0 + 1) * mmPerPx >= K.carveCrumbMm) out.push(pix); }); });
    return rest.concat(out.map(function (pix) { var x0 = w, y0 = seg.h, x1 = 0, y1 = 0; pix.forEach(function (p) { var x = p % w, y = (p - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }); return { pix: pix, x0: x0, y0: y0, x1: x1, y1: y1 }; }));
  }
  // HOLES SEEN AS A SPOT (owner photos of 42218, 31 Dec: a black beam's hole on cardboard shows deep shadow or the floor, rarely the floor all
  // round, so it is no hole in the region): inside a piece, a square K.blobMm[0] across whose lightness stands apart from the square ring round
  // it out to K.blobMm[1] (by K.blobStep in L, either way) while the ring is the piece's own (its pixels the region's) is a hole's centre;
  // the strongest of any overlapping are kept
  function holeBlobs(seg) {
    var mm = seg.mmPerPx; if (!mm || !K.blobHoles) return [];
    var w = seg.w, h = seg.h, L = seg.L, lab = seg.label, S = new Float64Array((w + 1) * (h + 1)), M = new Float64Array((w + 1) * (h + 1)), x, y;
    for (y = 0; y < h; y++) { var rs = 0, rm = 0; for (x = 0; x < w; x++) { var i = y * w + x; rs += L[i]; rm += lab[i] >= 0 ? 1 : 0; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + rs; M[(y + 1) * (w + 1) + x + 1] = M[y * (w + 1) + x + 1] + rm; } }
    var box = function (A, x0, y0, x1, y1) { return A[(y1 + 1) * (w + 1) + x1 + 1] - A[y0 * (w + 1) + x1 + 1] - A[(y1 + 1) * (w + 1) + x0] + A[y0 * (w + 1) + x0]; };
    var a = Math.max(1, Math.round(K.blobMm[0] / mm / 2)), b = Math.max(a + 1, Math.round(K.blobMm[1] / mm / 2)), st = Math.max(1, Math.round(K.blobGrid / mm)), out = [];
    // (only on a beam: a region at least K.blobLong times as long as wide, the spot within K.blobAxis of its width from its long axis)
    var ax = seg.regions.map(function (r) { var n = r.pix.length, mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0; r.pix.forEach(function (p) { mx += p % w; my += (p - p % w) / w; }); mx /= n; my /= n;
      r.pix.forEach(function (p) { var dx = p % w - mx, dy = (p - p % w) / w - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
      var tr = sxx + syy, dt = Math.sqrt((sxx - syy) * (sxx - syy) + 4 * sxy * sxy), l1 = (tr + dt) / 2 / n, l2 = Math.max(1e-9, (tr - dt) / 2 / n), th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
      return { mx: mx, my: my, c: Math.cos(th), s: Math.sin(th), long: Math.sqrt(l1 / l2), wid: Math.sqrt(12 * l2) }; });
    for (y = b; y < h - b; y += st) for (x = b; x < w - b; x += st) { if (lab[y * w + x] < 0) continue;
      var A0 = ax[lab[y * w + x]]; if (!A0 || (!K.blobLocal && (A0.long < K.blobLong || Math.abs(-(x - A0.mx) * A0.s + (y - A0.my) * A0.c) > K.blobAxis * A0.wid))) continue;
      var ni = (2 * a + 1) * (2 * a + 1), no = (2 * b + 1) * (2 * b + 1) - ni, si = box(S, x - a, y - a, x + a, y + a), so = box(S, x - b, y - b, x + b, y + b) - si;
      var mo = box(M, x - b, y - b, x + b, y + b) - box(M, x - a, y - a, x + a, y + a); if (mo < K.blobRing * no) continue;
      var c = so / no - si / ni; if (c > K.blobStep) out.push({ x: x, y: y, c: c }); } // (a hole is darker than the plastic round it)
    out.sort(function (p, q) { return q.c - p.c; }); var kept = [], r2 = (2 * a) * (2 * a);
    out.forEach(function (p) { if (!kept.some(function (q) { return (q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y) < r2 * 2; })) kept.push(p); });
    // (A BEAM OF ITS OWN ROUND EACH SPOT, K.blobLocal, 31 Dec: two beams touching share one region whose axis runs between them): a spot is
    //  kept where another lies K.studMm on (within K.blobPitch) and, across that line, the piece's plastic lies K.blobSide out on both sides
    if (K.blobLocal) { var g8 = K.studMm / mm, sd = K.blobSide / mm, plastic = function (px2, py2, k) { var xx = Math.round(px2), yy = Math.round(py2); return xx >= 0 && yy >= 0 && xx < w && yy < h && lab[yy * w + xx] === k; };
      kept = kept.filter(function (p) { var k = lab[p.y * w + p.x]; return kept.some(function (q) { if (q === p) return false; var dx = q.x - p.x, dy = q.y - p.y, g = Math.hypot(dx, dy);
        if (Math.abs(g / g8 - 1) > K.blobPitch) return false; var nx = -dy / g, ny = dx / g; return plastic(p.x + nx * sd, p.y + ny * sd, k) && plastic(p.x - nx * sd, p.y - ny * sd, k); }); }); }
    return kept.map(function (p) { var n = Math.round(Math.PI * a * a); return { x: p.x, y: p.y, n: n, d: 2 * a, used: false }; });
  }
  function holeChains(seg, blobs) { // (blobs: also the holes seen as spots, holeBlobs: only once the scale is known, never to find it)
    // (only on what the pieces lie on: inside the box floor when one was found, never the blanket's weave round it)
    var c = [], fb = seg.floorBox || [0, 0, seg.w - 1, seg.h - 1]; seg.regions.concat(seg.onSurface ? seeThrough(seg) : [], enclosed(seg)).forEach(function (r) { if (r.x0 < fb[0] || r.y0 < fb[1] || r.x1 > fb[2] || r.y1 > fb[3]) return; var bw = r.x1 - r.x0 + 1, bh = r.y1 - r.y0 + 1, n = r.pix.length;
      if (bw < 2 || bh < 2 || Math.max(bw, bh) > K.holeAlike * Math.min(bw, bh) || Math.abs(n / (bw * bh) - Math.PI / 4) > (r.see ? K.seeRound : K.holeRound)) return;
      // (inside a piece: the ring just round it is mostly not the surface, where a printed pattern's dots or a grid's crossings lie on it)
      var ring = 0, on = 0, g2 = Math.max(2, Math.round(Math.max(bw, bh) / 4)); for (var yy = r.y0 - g2; yy <= r.y1 + g2; yy++) for (var xx = r.x0 - g2; xx <= r.x1 + g2; xx++) {
        if (xx < 0 || yy < 0 || xx >= seg.w || yy >= seg.h || (xx >= r.x0 && xx <= r.x1 && yy >= r.y0 && yy <= r.y1)) continue; ring++; if (seg.onSurface(yy * seg.w + xx)) on++; }
      if (!ring || on > K.holeIn * ring) return;
      var sx = 0, sy = 0; r.pix.forEach(function (p) { sx += p % seg.w; sy += (p - p % seg.w) / seg.w; }); sx /= n; sy /= n;
      // (one hole found both ways is counted once)
      if (c.some(function (o) { return Math.abs(o.x - sx) < K.holeSame && Math.abs(o.y - sy) < K.holeSame; })) return;
      c.push({ x: sx, y: sy, n: n, d: 2 * Math.sqrt(n / Math.PI), used: false }); });
    (blobs ? holeBlobs(seg) : []).forEach(function (q) { if (!c.some(function (o) { return Math.abs(o.x - q.x) < K.holeSame && Math.abs(o.y - q.y) < K.holeSame; })) c.push(q); });
    var alike = function (p, q) { return q.n >= p.n / K.holeAlike && q.n <= p.n * K.holeAlike; }, chains = [];
    c.sort(function (p, q) { return p.x - q.x || p.y - q.y; });
    c.forEach(function (p) { if (p.used) return; var g0 = p.d / K.holeWide, best = null;
      c.forEach(function (q) { if (q === p || q.used || !alike(p, q)) return; var g = Math.hypot(q.x - p.x, q.y - p.y); if (g < K.holeMinGap || Math.abs(Math.log(g / g0)) > K.holeWideTol) return;
        var row = [p, q], ux = (q.x - p.x) / g, uy = (q.y - p.y) / g;
        for (var grow = true; grow;) { grow = false; var e = row[row.length - 1], tx = e.x + ux * g, ty = e.y + uy * g;
          c.forEach(function (r) { if (!grow && !r.used && row.indexOf(r) < 0 && alike(p, r) && Math.hypot(r.x - tx, r.y - ty) <= K.holeEven * g) { row.push(r); grow = true; } }); }
        if (row.length >= K.holeRow && (!best || row.length > best.row.length)) best = { row: row, g: Math.hypot(row[row.length - 1].x - p.x, row[row.length - 1].y - p.y) / (row.length - 1) }; });
      if (best) { best.row.forEach(function (r) { r.used = true; }); chains.push(best); } });
    return chains;
  }
  // a photo softened by n passes of a 3 x 3 box (the edge rows and columns kept), as 3 channels
  function soften(img, n) { var w = img.w, h = img.h, ch = img.ch || 3, d = new Float32Array(w * h * 3), x, y, k, i, j;
    for (i = 0; i < w * h; i++) for (k = 0; k < 3; k++) d[i * 3 + k] = img.data[i * ch + k];
    for (var pass = 0; pass < n; pass++) { var g = Float32Array.from(d); for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) for (k = 0; k < 3; k++) { var t = 0; for (j = -1; j <= 1; j++) for (i = -1; i <= 1; i++) t += g[((y + j) * w + x + i) * 3 + k]; d[(y * w + x) * 3 + k] = t / 9; } }
    return { w: w, h: h, ch: 3, data: Uint8ClampedArray.from(d) }; }
  function scaleFromHoles(img, opt) {
    opt = opt || {};
    // (A PHONE'S JPEG, tools/lego-pile.js --real, 29 Dec: its 8 px blocks broke the holes' round outlines, found on 1 of 4 Technic piles): the holes
    // are looked for on the photo softened by K.holeBlur passes of a 3 x 3 box, which rounds them again
    // (CAST SHADOWS, 30 Dec: taking them out finds more beams on the --side piles, but on the owner's cardboard-floor photo it took the shade
    // inside the holes too; so the holes are looked for with cast shadows taken out and, when that finds too few, with them left in)
    var soft1 = opt.seg ? null : soften(img, K.holeBlur), chains = function (cast) { var seg = opt.seg || segment(soft1, { mmPerPx: K.mmPerPx, within: opt.within, split: true, noCast: !cast }); return holeChains(seg).map(function (ch) { return K.stud / ch.g; }); };
    var votes = chains(true); if (votes.length < K.holeVotes && !opt.seg) votes = chains(false);
    if (votes.length < K.holeVotes) return null;
    // (the votes' densest cluster, not their median: owner photo of 42218, 1 Jan, three beams agreeing at 0.16 mm a pixel and two chains read at
    // twice a stud's pitch, 0.63 and 0.79, put the median among neither)
    return holeScale(votes);
  }
  function holeScale(votes) {
    var lv = votes.map(Math.log), around = function (c) { return lv.filter(function (v) { return Math.abs(v - c) <= K.holeAgree; }); }, near = lv.reduce(function (b, c) { var n = around(c); return n.length > b.length ? n : b; }, []);
    if (near.length < K.holeVotes || near.length < K.holeShare * lv.length) return null;
    return { mmPerPx: Math.exp(near.reduce(function (s, v) { return s + v; }, 0) / near.length), votes: votes.length, agree: near.length, from: 'holes' };
  }
  var api = { holeScale: holeScale, pixelParts: pixelParts, median: median, beamHoles: beamHoles, holeBlobs: holeBlobs, enclosed: enclosed, carveBeams: carveBeams, castShadows: castShadows, hullMask: hullMask, soften: soften, holeChains: holeChains, scaleFromHoles: scaleFromHoles, settle: settle, RULERS: RULERS, flatten: flatten, homography: homography, scaleFromPieces: scaleFromPieces, scaleFromSheet: scaleFromSheet, scaleFromSheetEdges: scaleFromSheetEdges, scaleFromBox: scaleFromBox, binOf: binOf, binsNear: binsNear, pack: pack, unpack: unpack, lab: lab, segment: segment, measure: measure, palette: palette, colourOf: colourOf, partOf: partOf, recognise: recognise, decide: decide, again: again, picDist: picDist, K: K };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LegoRecog = api;
})(this);
