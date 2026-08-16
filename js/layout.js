const {
  GRID_SIZE
} = require('./config')

const MAX_CONTENT_WIDTH = 480
const MIN_TOUCH_SIZE = 40

// 当前稳定版棋盘的基础宽度
const BASE_CONTENT_WIDTH = 350

// 从顶部内容到下方提示所需的基础高度
const BASE_REQUIRED_HEIGHT = 620

const MIN_SCALE = 0.72
const MAX_SCALE = 1.37

// 把数值限制在指定范围内
function clamp(
  value,
  minimum,
  maximum
) {
  return Math.max(
    minimum,
    Math.min(maximum, value)
  )
}

// 创建矩形
function createRect(
  x,
  y,
  width,
  height
) {
  return {
    x: x,
    y: y,
    width: Math.max(0, width),
    height: Math.max(0, height)
  }
}

// 将较小的视觉矩形扩展为方便点击的区域
function expandToMinimumTouchRect(
  rect,
  minimumSize
) {
  const targetSize =
    Number(minimumSize) ||
    MIN_TOUCH_SIZE

  const width = Math.max(
    targetSize,
    rect.width
  )

  const height = Math.max(
    targetSize,
    rect.height
  )

  return {
    x:
      rect.x -
      (width - rect.width) / 2,

    y:
      rect.y -
      (height - rect.height) / 2,

    width: width,
    height: height
  }
}

// 创建当前设备的完整布局
function createLayout(options) {
  const safeOptions =
    options || {}

  // 窗口尺寸缺失时使用常见手机尺寸
  const screenWidth = Math.max(
    1,
    Number(
      safeOptions.screenWidth
    ) || 375
  )

  const screenHeight = Math.max(
    1,
    Number(
      safeOptions.screenHeight
    ) || 667
  )

  const isPortrait =
    screenHeight >= screenWidth

  // 安全区域不存在时，
  // 默认整块窗口都是安全区域
  const inputSafeArea =
    safeOptions.safeArea || {}

  const safeLeft = clamp(
    Number(inputSafeArea.left) || 0,
    0,
    screenWidth
  )

  const safeTop = clamp(
    Number(inputSafeArea.top) || 0,
    0,
    screenHeight
  )

  const safeRight = clamp(
    Number(inputSafeArea.right) ||
      screenWidth,
    safeLeft,
    screenWidth
  )

  const safeBottom = clamp(
    Number(inputSafeArea.bottom) ||
      screenHeight,
    safeTop,
    screenHeight
  )

  // 小屏幕使用较窄的左右边距
  const horizontalMargin =
    screenWidth <= 340
      ? 12
      : 20

  const availableWidth = Math.max(
    1,
    safeRight -
      safeLeft -
      horizontalMargin * 2
  )

  // 手机尽量铺满，平板最大 480
  const contentWidth = Math.min(
    MAX_CONTENT_WIDTH,
    availableWidth
  )

  // 整套内容水平居中
  const contentX =
    safeLeft +
    (
      safeRight -
      safeLeft -
      contentWidth
    ) / 2

  // 读取微信胶囊底部位置
  const menuButtonRect =
    safeOptions.menuButtonRect || {}

  const menuBottom = clamp(
    Number(menuButtonRect.bottom) ||
      safeTop,
    safeTop,
    screenHeight
  )

  // 顶部内容避开安全区域和微信胶囊
  const topStart = Math.max(
    safeTop + 12,
    menuBottom + 18
  )

  // 根据宽度计算缩放
  const widthScale =
    contentWidth /
    BASE_CONTENT_WIDTH

  // 顶部起点到底部安全区域的可用高度
  const availableHeight = Math.max(
    1,
    safeBottom -
      topStart -
      12
  )

  // 根据高度计算缩放
  const heightScale =
    availableHeight /
    BASE_REQUIRED_HEIGHT

  // 宽度和高度都必须放得下
  const scale = clamp(
    Math.min(
      widthScale,
      heightScale
    ),
    MIN_SCALE,
    MAX_SCALE
  )

  // ==============================
  // 棋盘
  // ==============================

  const boardWidth = Math.min(
    MAX_CONTENT_WIDTH,
    350 * scale
  )

  const boardX =
    contentX +
    (
      contentWidth -
      boardWidth
    ) / 2

  const boardY =
    topStart +
    100 * scale

  const boardPadding =
    10 * scale

  const gap =
    8 * scale

  const cellSize =
    (
      boardWidth -
      boardPadding * 2 -
      gap * (GRID_SIZE - 1)
    ) / GRID_SIZE

  const boardRect = createRect(
    boardX,
    boardY,
    boardWidth,
    boardWidth
  )

  // ==============================
  // 顶部标题和分数
  // ==============================

  const scoreBoxWidth =
    100 * scale

  const scoreBoxHeight =
    60 * scale

  const scoreRect = createRect(
    contentX +
      contentWidth -
      scoreBoxWidth -
      4 * scale,

    topStart,

    scoreBoxWidth,
    scoreBoxHeight
  )

  const settingsButtonSize =
    38 * scale

  const settingsButtonRect =
    createRect(
      scoreRect.x -
        settingsButtonSize -
        17 * scale,

      topStart +
        11 * scale,

      settingsButtonSize,
      settingsButtonSize
    )

  const settingsButtonHitRect =
    expandToMinimumTouchRect(
      settingsButtonRect,
      MIN_TOUCH_SIZE
    )

  const titleX =
    contentX + 4 * scale

  const titleRect = createRect(
    titleX,
    topStart,
    Math.max(
      80,
      settingsButtonRect.x -
        titleX -
        8 * scale
    ),
    60 * scale
  )

  const bestScoreRect =
    createRect(
      scoreRect.x,
      scoreRect.y +
        scoreRect.height +
        2 * scale,
      scoreRect.width,
      28 * scale
    )

  // ==============================
  // 顶部“新游戏”按钮
  // ==============================

  const newGameButtonRect =
    createRect(
      contentX + 4 * scale,
      topStart + 55 * scale,
      90 * scale,
      34 * scale
    )

  const newGameButtonHitRect =
    expandToMinimumTouchRect(
      newGameButtonRect,
      MIN_TOUCH_SIZE
    )

  // ==============================
  // 设置面板
  // ==============================

  // 小屏上仍保留足够的开关点击空间
  const settingsPanelWidth =
    clamp(
      164 * scale,
      150,
      contentWidth
    )

  const settingsPanelHeight =
    Math.max(
      96,
      104 * scale
    )

  const settingsPanelRect =
    createRect(
      contentX +
        contentWidth -
        settingsPanelWidth,

      settingsButtonRect.y +
        settingsButtonRect.height +
        8 * scale,

      settingsPanelWidth,
      settingsPanelHeight
    )

  const settingRowHeight =
    settingsPanelRect.height / 2

  const toggleWidth =
    Math.max(
      38,
      42 * scale
    )

  const toggleHeight =
    Math.max(
      22,
      24 * scale
    )

  const toggleX =
    settingsPanelRect.x +
    settingsPanelRect.width -
    toggleWidth -
    16 * scale

  const soundToggleRect =
    createRect(
      toggleX,

      settingsPanelRect.y +
        (
          settingRowHeight -
          toggleHeight
        ) / 2,

      toggleWidth,
      toggleHeight
    )

  const vibrationToggleRect =
    createRect(
      toggleX,

      settingsPanelRect.y +
        settingRowHeight +
        (
          settingRowHeight -
          toggleHeight
        ) / 2,

      toggleWidth,
      toggleHeight
    )

  const soundToggleHitRect =
    expandToMinimumTouchRect(
      soundToggleRect,
      MIN_TOUCH_SIZE
    )

  const vibrationToggleHitRect =
    expandToMinimumTouchRect(
      vibrationToggleRect,
      MIN_TOUCH_SIZE
    )

  // ==============================
  // 棋盘下方提示
  // ==============================

  const tipRect =
    createRect(
      contentX,
      boardRect.y +
        boardRect.height +
        20 * scale,
      contentWidth,
      28 * scale
    )

  // ==============================
  // 游戏结束面板
  // ==============================

  const gameOverBoxWidth =
    Math.max(
      240,
      boardWidth -
        40 * scale
    )

  const gameOverBoxHeight =
    220 * scale

  const gameOverBoxRect =
    createRect(
      contentX +
        (
          contentWidth -
          gameOverBoxWidth
        ) / 2,

      boardRect.y +
        (
          boardRect.height -
          gameOverBoxHeight
        ) / 2,

      gameOverBoxWidth,
      gameOverBoxHeight
    )

  const restartButtonRect =
    createRect(
      gameOverBoxRect.x +
        (
          gameOverBoxRect.width -
          140 * scale
        ) / 2,

      gameOverBoxRect.y +
        135 * scale,

      140 * scale,
      50 * scale
    )

  const restartButtonHitRect =
    expandToMinimumTouchRect(
      restartButtonRect,
      MIN_TOUCH_SIZE
    )

  // ==============================
  // 字号
  // ==============================

  const fontSizes = {
    title: Math.max(
      20,
      30 * scale
    ),

    scoreLabel: Math.max(
      11,
      14 * scale
    ),

    scoreValue: Math.max(
      16,
      22 * scale
    ),

    bestScore: Math.max(
      11,
      14 * scale
    ),

    newGame: Math.max(
      12,
      15 * scale
    ),

    tip: Math.max(
      12,
      16 * scale
    ),

    settings: Math.max(
      13,
      16 * scale
    ),

    gameOverTitle: Math.max(
      22,
      30 * scale
    ),

    gameOverScore: Math.max(
      14,
      18 * scale
    ),

    restart: Math.max(
      14,
      18 * scale
    ),

    orientationTitle: Math.max(
      24,
      30 * Math.min(
        1,
        screenWidth / 390
      )
    ),

    orientationSubtitle: Math.max(
      14,
      17 * Math.min(
        1,
        screenWidth / 390
      )
    )
  }

  // ==============================
  // 圆角
  // ==============================

  const radii = {
    score: 12 * scale,
    button: 10 * scale,
    board: 16 * scale,
    tile: 10 * scale,
    panel: 14 * scale,
    toggle: toggleHeight / 2,
    gameOver: 16 * scale,
    restart: 12 * scale
  }

  return {
    screenWidth: screenWidth,
    screenHeight: screenHeight,
    isPortrait: isPortrait,

    safeLeft: safeLeft,
    safeTop: safeTop,
    safeRight: safeRight,
    safeBottom: safeBottom,

    horizontalMargin:
      horizontalMargin,

    availableWidth:
      availableWidth,

    availableHeight:
      availableHeight,

    contentWidth:
      contentWidth,

    contentX:
      contentX,

    menuBottom:
      menuBottom,

    topStart:
      topStart,

    widthScale:
      widthScale,

    heightScale:
      heightScale,

    scale:
      scale,

    boardWidth:
      boardWidth,

    boardX:
      boardX,

    boardPadding:
      boardPadding,

    gap:
      gap,

    cellSize:
      cellSize,

    titleRect:
      titleRect,

    scoreRect:
      scoreRect,

    bestScoreRect:
      bestScoreRect,

    settingsButtonRect:
      settingsButtonRect,

    settingsButtonHitRect:
      settingsButtonHitRect,

    settingsPanelRect:
      settingsPanelRect,

    soundToggleRect:
      soundToggleRect,

    soundToggleHitRect:
      soundToggleHitRect,

    vibrationToggleRect:
      vibrationToggleRect,

    vibrationToggleHitRect:
      vibrationToggleHitRect,

    boardRect:
      boardRect,

    tipRect:
      tipRect,

    newGameButtonRect:
      newGameButtonRect,

    newGameButtonHitRect:
      newGameButtonHitRect,

    gameOverBoxRect:
      gameOverBoxRect,

    restartButtonRect:
      restartButtonRect,

    restartButtonHitRect:
      restartButtonHitRect,

    fontSizes:
      fontSizes,

    radii:
      radii
  }
}

module.exports = {
  createLayout,
  expandToMinimumTouchRect,
  MAX_CONTENT_WIDTH,
  MIN_TOUCH_SIZE
}