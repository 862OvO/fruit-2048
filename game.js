const CONFIG = require('./js/config')
const GameLogic = require('./js/gameLogic')
const Animation = require('./js/animation')

const {
  createRenderer
} = require('./js/renderer')

const {
  createDirectionQueue
} = require('./js/input')

const {
  createFeedbackManager
} = require('./js/feedback')

const {
  createSettingsController
} = require('./js/settings')

const {
  createLayout
} = require('./js/layout')

// 开启右上角胶囊菜单中的“转发给朋友”和“分享到朋友圈”
// 不注册自定义分享回调，沿用微信公众平台审核通过的固定分享素材
function enableShareMenu() {
  if (
    typeof wx.showShareMenu !==
    'function'
  ) {
    console.warn(
      '当前微信基础库不支持 wx.showShareMenu'
    )
    return
  }

  wx.showShareMenu({
    withShareTicket: false,
    menus: [
      'shareAppMessage',
      'shareTimeline'
    ],
    fail(error) {
      console.warn(
        '开启微信分享菜单失败',
        error
      )
    }
  })
}

enableShareMenu()

const directionQueue =
  createDirectionQueue(
    CONFIG.INPUT_QUEUE_LIMIT
  )

  const settings =
  createSettingsController()

const feedback =
  createFeedbackManager({
    soundEnabled:
      settings.getSoundEnabled(),

    vibrationEnabled:
      settings.getVibrationEnabled()
  })

// ================================
// 1. 创建画布并获取屏幕信息
// ================================

const canvas = wx.createCanvas()
const ctx = canvas.getContext('2d')

const windowInfo = wx.getWindowInfo
  ? wx.getWindowInfo()
  : wx.getSystemInfoSync()

  let screenWidth =
  windowInfo.windowWidth

let screenHeight =
  windowInfo.windowHeight

let pixelRatio =
  windowInfo.pixelRatio || 1

// 设置 Canvas 的逻辑尺寸和物理像素尺寸
function applyCanvasSize(
  nextWidth,
  nextHeight,
  nextPixelRatio
) {
  screenWidth = Math.max(
    1,
    Number(nextWidth) || 375
  )

  screenHeight = Math.max(
    1,
    Number(nextHeight) || 667
  )

  pixelRatio = Math.max(
    1,
    Number(nextPixelRatio) || 1
  )

  // 修改宽高会重置画布状态
  canvas.width =
    Math.round(
      screenWidth * pixelRatio
    )

  canvas.height =
    Math.round(
      screenHeight * pixelRatio
    )

  // 后续绘制继续使用逻辑像素坐标
  ctx.scale(
    pixelRatio,
    pixelRatio
  )
}

// 首次进入时设置画布尺寸
applyCanvasSize(
  screenWidth,
  screenHeight,
  pixelRatio
)

const renderer = createRenderer({
  canvas: canvas,
  ctx: ctx,
  screenWidth: screenWidth,
  screenHeight: screenHeight
})

// 当前响应式布局和横屏暂停状态
let currentLayout = null
let orientationPaused = false

// 安全读取微信右上角胶囊区域
function getMenuButtonRectSafely() {
  try {
    if (
      typeof wx
        .getMenuButtonBoundingClientRect ===
      'function'
    ) {
      return wx
        .getMenuButtonBoundingClientRect()
    }
  } catch (error) {
    console.warn(
      '读取胶囊位置失败',
      error
    )
  }

  return null
}

// 创建首次进入游戏时的布局
// 根据最新窗口信息重新创建布局
function refreshResponsiveLayout(
  nextWindowInfo
) {
  const latestWindowInfo =
    nextWindowInfo ||
    (
      wx.getWindowInfo
        ? wx.getWindowInfo()
        : wx.getSystemInfoSync()
    )

  // 更新 Canvas 尺寸
  applyCanvasSize(
    latestWindowInfo.windowWidth,
    latestWindowInfo.windowHeight,
    latestWindowInfo.pixelRatio ||
      pixelRatio
  )

  // 更新全部界面坐标
  currentLayout = createLayout({
    screenWidth: screenWidth,
    screenHeight: screenHeight,

    safeArea:
      latestWindowInfo.safeArea ||
      null,

    menuButtonRect:
      getMenuButtonRectSafely()
  })

  orientationPaused =
    !currentLayout.isPortrait

  renderer.setLayout(
    currentLayout
  )
}

// 首次进入游戏时创建布局
refreshResponsiveLayout(
  windowInfo
)

// 窗口尺寸变化时重新计算布局
function handleWindowResize() {
  // 记录变化前是否处于横屏暂停状态
  const wasOrientationPaused =
    orientationPaused

  const latestWindowInfo =
    wx.getWindowInfo
      ? wx.getWindowInfo()
      : wx.getSystemInfoSync()

  refreshResponsiveLayout(
    latestWindowInfo
  )

  // Canvas 修改尺寸后需要立即重绘
  drawScene()

  // 从横屏恢复到竖屏后，继续处理等待队列
  if (
    wasOrientationPaused &&
    !orientationPaused
  ) {
    resumeQueuedDirection()
  }
}


if (
  typeof wx.onWindowResize ===
  'function'
) {
  wx.onWindowResize(
    handleWindowResize
  )
}


// ================================
// 2. 游戏基础数据
// ================================

// 0 表示空格，1、2、3……表示水果等级
let board = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0]
]

let score = 0

// 从本地读取历史最高分；没有记录时使用 0
let bestScore = Number(wx.getStorageSync('bestScore')) || 0

let gameOver = false

// 重新开始按钮的位置和大小
let restartButton = {
  x: 0,
  y: 0,
  width: 0,
  height: 0
}

// 顶部“新游戏”按钮的位置和大小
let newGameButton = {
  x: 0,
  y: 0,
  width: 0,
  height: 0
}

// 记录手指触摸的起点
let touchStartX = 0
let touchStartY = 0

// 显示在棋盘底部的提示文字
let tipText = '滑动屏幕，合成相同的水果'

// 动画全部结束后，更新分数、结束状态和画面
function completeAnimatedMove(successText) {
  if (score > bestScore) {
    bestScore = score

    wx.setStorageSync(
      'bestScore',
      bestScore
    )
  }

  if (GameLogic.isGameOver(board)) {
    gameOver = true
    tipText = '游戏结束'

    // 每局只触发一次结束音效和明显震动
    const firstGameOverFeedback =
      feedback.playGameOver()

    if (firstGameOverFeedback) {
      feedback.vibrateStrong()
    }

    // 游戏结束后不再执行排队操作
    directionQueue.clear()
  } else {
    tipText = successText
  }

  drawGame()

  // 当前动画结束，马上执行下一条操作
  if (!gameOver) {
    processNextQueuedDirection()
  }
}

// 真正执行一个方向
function runDirection(direction) {
  if (direction === 'left') {
    executeAnimatedMove(
      'left',
      '向左移动中',
      '向左移动成功'
    )
  } else if (direction === 'right') {
    executeAnimatedMove(
      'right',
      '向右移动中',
      '向右移动成功'
    )
  } else if (direction === 'up') {
    executeAnimatedMove(
      'up',
      '向上移动中',
      '向上移动成功'
    )
  } else if (direction === 'down') {
    executeAnimatedMove(
      'down',
      '向下移动中',
      '向下移动成功'
    )
  }
}


// 接收玩家的新滑动
function handleDirection(direction) {
  if (
    orientationPaused ||
    gameOver ||
    settings.isOpen()
  ) {
    return
  }

  // 动画中：把操作放进等待队列
  if (animationController.isRunning()) {
    directionQueue.enqueue(direction)
    return
  }

  // 当前空闲：立即执行
  runDirection(direction)
}

// 当前动画结束后执行下一条等待操作
function processNextQueuedDirection() {
  if (gameOver) {
    directionQueue.clear()
    return
  }

  // 设置面板打开时暂停队列
  // 不取出队首操作，关闭面板后继续执行
  if (
    orientationPaused ||
    settings.isOpen()
  ) {
    return
  }

  // 动画还未结束时不执行下一步
  if (animationController.isRunning()) {
    return
  }

  const nextDirection =
    directionQueue.takeNext()

  if (nextDirection) {
    runDirection(nextDirection)
  }
}

// 设置面板关闭后恢复排队操作
function resumeQueuedDirection() {
  if (
    orientationPaused ||
    settings.isOpen() ||
    gameOver ||
    animationController.isRunning()
  ) {
    return
  }

  processNextQueuedDirection()
}

// 整个棋盘向左移动
// 使用动画执行一次移动
function executeAnimatedMove(
  direction,
  movingText,
  successText
) {
  // 当前动画没有结束时，暂时不执行新的移动
  if (animationController.isRunning()) {
    return
  }

  const result =
    GameLogic.calculateMove(
      board,
      direction
    )

  // 无效移动不生成新水果
  if (!result.moved) {
    tipText = '棋盘没有发生变化'
    drawGame()

    // 无效操作结束后继续执行队列
    processNextQueuedDirection()
    return
  }

// 只有棋盘真正发生移动时才触发反馈
feedback.playMove()
feedback.vibrateShort()

  const boardBefore =
    GameLogic.cloneBoard(board)

  tipText = movingText

  animationController.playMove(
    {
      boardBefore: boardBefore,
      movements: result.movements
    },

    function () {
      // 移动结束后，先提交合并后的棋盘和分数
      board = GameLogic.cloneBoard(
        result.nextBoard
      )

      score += result.scoreGain
      tipText = '水果合并中'

      // 本轮发生合并时，只触发一次合并反馈
if (
  result.merges &&
  result.merges.length > 0
) {
  feedback.playMerge()
  feedback.vibrateMedium()
}

      // 播放合并回弹动画
      animationController.playMerge(
        {
          boardAfterMove:
            GameLogic.cloneBoard(
              result.nextBoard
            ),

          merges: result.merges
        },

        function () {
          // 回弹结束后生成新水果
          const spawn =
            GameLogic.addRandomFruit(board)

          tipText = '新水果出现中'

          // 成功生成新水果时播放生成音效
if (spawn) {
  feedback.playSpawn()
}

          // 播放新水果弹出动画
          animationController.playSpawn(
            {
              boardAfterSpawn:
                GameLogic.cloneBoard(board),

              spawn: spawn
            },

            function () {
              completeAnimatedMove(
                successText
              )
            }
          )
        }
      )
    }
  )
}

// 整个棋盘向左移动
// 向左移动
function moveLeft() {
  handleDirection('left')
}

// 整个棋盘向右移动
// 向右移动
function moveRight() {
  handleDirection('right')
}

// 整个棋盘向上移动
// 向上移动
function moveUp() {
  handleDirection('up')
}

// 整个棋盘向下移动
// 向下移动
function moveDown() {
  handleDirection('down')
}

// ================================
// 3. 绘制圆角矩形
// ================================

function drawRoundedRect(x, y, width, height, radius, color) {
  ctx.beginPath()

  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + width - radius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius)

  ctx.lineTo(x + width, y + height - radius)
  ctx.quadraticCurveTo(
    x + width,
    y + height,
    x + width - radius,
    y + height
  )

  ctx.lineTo(x + radius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius)

  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)

  ctx.closePath()

  ctx.fillStyle = color
  ctx.fill()
}


// ================================
// 4. 绘制标题和分数
// ================================

function drawHeader() {
  const layout = currentLayout

  const titleRect =
    layout.titleRect

  const scoreRect =
    layout.scoreRect

  const bestScoreRect =
    layout.bestScoreRect

  const newGameVisualRect =
    layout.newGameButtonRect

  // 点击检测使用至少 40px 的区域
  newGameButton =
    layout.newGameButtonHitRect

  // ==============================
  // 标题
  // ==============================

  ctx.fillStyle = '#5d4037'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'

  ctx.font =
    `bold ${layout.fontSizes.title}px sans-serif`

  ctx.fillText(
    '果趣叠方阵',
    titleRect.x,
    titleRect.y +
      titleRect.height / 2
  )

  // ==============================
  // 分数框
  // ==============================

  drawRoundedRect(
    scoreRect.x,
    scoreRect.y,
    scoreRect.width,
    scoreRect.height,
    layout.radii.score,
    '#8d6e63'
  )

  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font =
    `${layout.fontSizes.scoreLabel}px sans-serif`

  ctx.fillText(
    '分数',
    scoreRect.x +
      scoreRect.width / 2,
    scoreRect.y +
      scoreRect.height * 0.3
  )

  ctx.font =
    `bold ${layout.fontSizes.scoreValue}px sans-serif`

  ctx.fillText(
    score,
    scoreRect.x +
      scoreRect.width / 2,
    scoreRect.y +
      scoreRect.height * 0.7
  )

  // ==============================
  // 最高分
  // ==============================

  ctx.fillStyle = '#8d6e63'
  ctx.textAlign = 'center'

  ctx.font =
    `${layout.fontSizes.bestScore}px sans-serif`

  ctx.fillText(
    `最高：${bestScore}`,
    bestScoreRect.x +
      bestScoreRect.width / 2,
    bestScoreRect.y +
      bestScoreRect.height / 2
  )

  // ==============================
  // 新游戏按钮
  // ==============================

  drawRoundedRect(
    newGameVisualRect.x,
    newGameVisualRect.y,
    newGameVisualRect.width,
    newGameVisualRect.height,
    layout.radii.button,
    '#ffb74d'
  )

  ctx.fillStyle = '#5d4037'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font =
    `bold ${layout.fontSizes.newGame}px sans-serif`

  ctx.fillText(
    '新游戏',
    newGameVisualRect.x +
      newGameVisualRect.width / 2,
    newGameVisualRect.y +
      newGameVisualRect.height / 2
  )
}


// ================================
// 5. 绘制棋盘
// ================================

function drawBoard(
  boardToDraw,
  hiddenTileIds
) {
  renderer.drawBoard(
    boardToDraw || board,
    hiddenTileIds || []
  )

  renderer.drawSettingsButton(
    settings.isOpen()
  )

  if (settings.isOpen()) {
    renderer.drawSettingsPanel({
      soundEnabled:
        settings.getSoundEnabled(),

      vibrationEnabled:
        settings.getVibrationEnabled()
    })
  }
}


// ================================
// 6. 绔制操作提示
// ================================

function drawTip() {
  const layout = currentLayout
  const tipRect = layout.tipRect

  ctx.fillStyle = '#8d6e63'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font =
    `${layout.fontSizes.tip}px sans-serif`

  ctx.fillText(
    tipText,
    tipRect.x +
      tipRect.width / 2,

    tipRect.y +
      tipRect.height / 2
  )
}

function drawGameOver() {
  const layout = currentLayout

  const boxRect =
    layout.gameOverBoxRect

  const restartVisualRect =
    layout.restartButtonRect

  // 点击检测使用响应式点击区域
  restartButton =
    layout.restartButtonHitRect

  // 半透明结束面板
  drawRoundedRect(
    boxRect.x,
    boxRect.y,
    boxRect.width,
    boxRect.height,
    layout.radii.gameOver,
    'rgba(93, 64, 55, 0.94)'
  )

  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // 游戏结束标题
  ctx.font =
    `bold ${layout.fontSizes.gameOverTitle}px sans-serif`

  ctx.fillText(
    '游戏结束',
    boxRect.x +
      boxRect.width / 2,

    boxRect.y +
      boxRect.height * 0.23
  )

  // 最终得分
  ctx.font =
    `${layout.fontSizes.gameOverScore}px sans-serif`

  ctx.fillText(
    `最终得分：${score}`,
    boxRect.x +
      boxRect.width / 2,

    boxRect.y +
      boxRect.height * 0.43
  )

  // 重新开始按钮背景
  drawRoundedRect(
    restartVisualRect.x,
    restartVisualRect.y,
    restartVisualRect.width,
    restartVisualRect.height,
    layout.radii.restart,
    '#ffb74d'
  )

  ctx.fillStyle = '#5d4037'

  ctx.font =
    `bold ${layout.fontSizes.restart}px sans-serif`

  ctx.fillText(
    '重新开始',
    restartVisualRect.x +
      restartVisualRect.width / 2,

    restartVisualRect.y +
      restartVisualRect.height / 2
  )
}

// ================================
// 7. 绘制整个游戏画面
// ================================

// 横屏提示遮罩
function drawOrientationOverlay() {
  const scale =
    currentLayout
      ? currentLayout.scale
      : 1

  const centerX =
    screenWidth / 2

  const centerY =
    screenHeight / 2

  const cardWidth =
    Math.min(
      screenWidth - 40,
      360
    )

  const cardHeight =
    Math.min(
      screenHeight - 40,
      150
    )

  const cardX =
    centerX - cardWidth / 2

  const cardY =
    centerY - cardHeight / 2

  ctx.save()

  // 覆盖游戏画面
  ctx.fillStyle =
    'rgba(255, 248, 232, 0.98)'

  ctx.fillRect(
    0,
    0,
    screenWidth,
    screenHeight
  )

  // 中央提示卡片
  drawRoundedRect(
    cardX,
    cardY,
    cardWidth,
    cardHeight,
    Math.max(12, 16 * scale),
    '#ffffff'
  )

  ctx.fillStyle = '#5d4037'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font =
    `bold ${Math.max(
      22,
      28 * scale
    )}px sans-serif`

  ctx.fillText(
    '请旋转为竖屏',
    centerX,
    centerY - 18 * scale
  )

  ctx.fillStyle = '#8d6e63'

  ctx.font =
    `${Math.max(
      14,
      16 * scale
    )}px sans-serif`

  ctx.fillText(
    '返回竖屏后可继续游戏',
    centerX,
    centerY + 24 * scale
  )

  ctx.restore()
}

// 绘制指定棋盘，用于静止画面和动画画面
function drawScene(
  boardToDraw,
  hiddenTileIds
) {
  ctx.fillStyle = '#fff8e7'
  ctx.fillRect(
    0,
    0,
    screenWidth,
    screenHeight
  )

  drawHeader()

  drawBoard(
    boardToDraw,
    hiddenTileIds
  )

  drawTip()

  if (gameOver) {
    drawGameOver()
  }

  if (orientationPaused) {
    drawOrientationOverlay()
  }
}

// 绘制当前正式棋盘
function drawGame() {
  drawScene(board, [])
}

const animationController =
  Animation.createAnimationController({
    renderer: renderer,

    drawBaseFrame: function (
      boardForFrame,
      hiddenTileIds
    ) {
      drawScene(
        boardForFrame,
        hiddenTileIds
      )
    }
  })

function isRestartButtonTouched(x, y) {
  return (
    x >= restartButton.x &&
    x <= restartButton.x + restartButton.width &&
    y >= restartButton.y &&
    y <= restartButton.y + restartButton.height
  )
}

function isNewGameButtonTouched(x, y) {
  return (
    x >= newGameButton.x &&
    x <= newGameButton.x + newGameButton.width &&
    y >= newGameButton.y &&
    y <= newGameButton.y + newGameButton.height
  )
}

function startGame() {
  animationController.cancel()
  directionQueue.clear()

  // 新的一局允许再次触发游戏结束反馈
  feedback.resetGameOverFeedback()

  score = 0
  gameOver = false
  tipText =
    '滑动屏幕，合成相同的水果'

  board = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ]

  // 开局随机生成两个低级水果
  GameLogic.addRandomFruit(board)
  GameLogic.addRandomFruit(board)

  drawGame()
}

startGame()

// 小游戏从后台回到前台后，稍晚恢复 Canvas
if (
  typeof wx.onShow ===
  'function'
) {
  wx.onShow(function () {
    setTimeout(function () {
      const latestWindowInfo =
        wx.getWindowInfo
          ? wx.getWindowInfo()
          : wx.getSystemInfoSync()

      refreshResponsiveLayout(
        latestWindowInfo
      )

      drawGame()
    }, 120)
  })
}

// 判断坐标是否位于矩形区域内
function isPointInsideRect(x, y, rect) {
  return (
    x >= rect.x &&
    x <= rect.x + rect.width &&
    y >= rect.y &&
    y <= rect.y + rect.height
  )
}

// 切换音效开关
function handleSoundToggle() {
  const wasEnabled =
    settings.getSoundEnabled()

  if (wasEnabled) {
    // 关闭前播放最后一次按钮反馈
    feedback.playButton()
    feedback.vibrateShort()

    settings.setSoundEnabled(false)

    // 稍后再停止音频，让按钮声有时间播放
    setTimeout(function () {
      if (
        !settings.getSoundEnabled()
      ) {
        feedback.setSoundEnabled(false)
      }
    }, 120)
  } else {
    settings.setSoundEnabled(true)
    feedback.setSoundEnabled(true)

    feedback.playButton()
    feedback.vibrateShort()
  }

  drawScene()
}

// 切换震动开关
function handleVibrationToggle() {
  const wasEnabled =
    settings.getVibrationEnabled()

  if (wasEnabled) {
    // 关闭前触发最后一次震动
    feedback.playButton()
    feedback.vibrateShort()

    settings.setVibrationEnabled(false)
    feedback.setVibrationEnabled(false)
  } else {
    settings.setVibrationEnabled(true)
    feedback.setVibrationEnabled(true)

    feedback.playButton()
    feedback.vibrateShort()
  }

  drawScene()
}

// 手指按下时，记录起点
wx.onTouchStart(function (event) {
  if (orientationPaused) {
    return
  }

  const changedTouches =
    event &&
    event.changedTouches
      ? event.changedTouches
      : []

  if (changedTouches.length === 0) {
    return
  }

  const touch =
    changedTouches[0]

  touchStartX = touch.clientX
  touchStartY = touch.clientY
})

// 手指松开时，先处理设置，再处理游戏操作
wx.onTouchEnd(function (event) {
  if (orientationPaused) {
    return
  }

  const changedTouches =
    event &&
    event.changedTouches
      ? event.changedTouches
      : []

  if (changedTouches.length === 0) {
    return
  }

  const touch =
    changedTouches[0]

  const endX = touch.clientX
  const endY = touch.clientY

  // 1. 点击设置齿轮
  const settingsButtonRect =
  renderer.getSettingsButtonHitRect()

  if (
    isPointInsideRect(
      endX,
      endY,
      settingsButtonRect
    )
  ) {
    feedback.playButton()
    feedback.vibrateShort()

    settings.toggle()
drawScene()

// 关闭设置面板时恢复暂停的队列
if (!settings.isOpen()) {
  resumeQueuedDirection()
}

return
  }

  // 2. 设置面板打开时
  if (settings.isOpen()) {
    const soundToggleRect =
  renderer.getSoundToggleHitRect()

  const vibrationToggleRect =
  renderer.getVibrationToggleHitRect()

    // 点击音效开关
    if (
      isPointInsideRect(
        endX,
        endY,
        soundToggleRect
      )
    ) {
      handleSoundToggle()
      return
    }

    // 点击震动开关
    if (
      isPointInsideRect(
        endX,
        endY,
        vibrationToggleRect
      )
    ) {
      handleVibrationToggle()
      return
    }

    const panelRect =
      renderer.getSettingsPanelRect()

    // 点击面板外时自动收起
    if (
      !isPointInsideRect(
        endX,
        endY,
        panelRect
      )
    ) {
      settings.close()
      drawScene()
      resumeQueuedDirection()
    }

    // 面板打开期间不执行游戏按钮或滑动
    return
  }

  // 3. 顶部“新游戏”按钮
  if (
    isNewGameButtonTouched(
      endX,
      endY
    )
  ) {
    feedback.playButton()
    feedback.vibrateShort()

    startGame()
    return
  }

  // 4. 游戏结束后的“重新开始”按钮
  if (
    gameOver &&
    isRestartButtonTouched(
      endX,
      endY
    )
  ) {
    feedback.playButton()
    feedback.vibrateShort()

    startGame()
    return
  }

  // 5. 最后判断滑动方向
  detectSwipeDirection(
    endX,
    endY
  )
})

// 根据手指移动距离判断滑动方向
function detectSwipeDirection(
  endX,
  endY
) {
  if (
    gameOver ||
    settings.isOpen()
  ) {
    return
  }

  const deltaX =
    endX - touchStartX

  const deltaY =
    endY - touchStartY

  const minimumDistance = 30

  // 滑动距离过短，不视为有效滑动
  if (
    Math.abs(deltaX) <
      minimumDistance &&
    Math.abs(deltaY) <
      minimumDistance
  ) {
    return
  }

  // 横向距离更大
  if (
    Math.abs(deltaX) >
    Math.abs(deltaY)
  ) {
    if (deltaX > 0) {
      moveRight()
    } else {
      moveLeft()
    }

    return
  }

  // 纵向距离更大
  if (deltaY > 0) {
    moveDown()
  } else {
    moveUp()
  }
}
