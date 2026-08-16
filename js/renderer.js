const {
  GRID_SIZE,
  FRUITS,
  FRUIT_COLORS
} = require('./config')

// 创建渲染器
function createRenderer(options) {
  const canvas = options.canvas
  const ctx = options.ctx
  const screenWidth = options.screenWidth
  const screenHeight = options.screenHeight

  // 当前设备的响应式布局
let currentLayout = null

// 设置当前响应式布局
function setLayout(layout) {
  currentLayout = layout
}

// 读取当前响应式布局
function getLayout() {
  if (!currentLayout) {
    throw new Error(
      'Renderer layout has not been set'
    )
  }

  return currentLayout
}

  // 绘制圆角矩形
  function drawRoundedRect(
    x,
    y,
    width,
    height,
    radius,
    color
  ) {
    ctx.beginPath()

    ctx.moveTo(x + radius, y)
    ctx.lineTo(x + width - radius, y)

    ctx.quadraticCurveTo(
      x + width,
      y,
      x + width,
      y + radius
    )

    ctx.lineTo(
      x + width,
      y + height - radius
    )

    ctx.quadraticCurveTo(
      x + width,
      y + height,
      x + width - radius,
      y + height
    )

    ctx.lineTo(
      x + radius,
      y + height
    )

    ctx.quadraticCurveTo(
      x,
      y + height,
      x,
      y + height - radius
    )

    ctx.lineTo(x, y + radius)

    ctx.quadraticCurveTo(
      x,
      y,
      x + radius,
      y
    )

    ctx.closePath()

    ctx.fillStyle = color
    ctx.fill()
  }

  // 棋盘布局参数
  // 棋盘布局统一读取响应式布局
function getBoardLayout() {
  const layout = getLayout()

  return {
    boardX:
      layout.boardRect.x,

    boardY:
      layout.boardRect.y,

    boardWidth:
      layout.boardRect.width,

    boardHeight:
      layout.boardRect.height,

    boardPadding:
      layout.boardPadding,

    gap:
      layout.gap,

    cellSize:
      layout.cellSize
  }
}

  // 获取设置按钮的位置
  // 获取设置按钮的视觉位置
function getSettingsButtonRect() {
  return getLayout()
    .settingsButtonRect
}

// 获取设置按钮的点击区域
function getSettingsButtonHitRect() {
  return getLayout()
    .settingsButtonHitRect
}

  // 绘制设置按钮
  function drawSettingsButton(
    settingsOpen
  ) {
    const layout = getLayout()

    const rect =
      getSettingsButtonRect()

    ctx.save()

    drawRoundedRect(
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      layout.radii.button,
      settingsOpen
        ? '#8f7a66'
        : '#eee4da'
    )

    ctx.fillStyle =
      settingsOpen
        ? '#ffffff'
        : '#6b5b53'

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const gearFontSize = Math.max(
      18,
      21 * layout.scale
    )

    ctx.font =
      `${gearFontSize}px sans-serif`

    ctx.fillText(
      '⚙',
      rect.x + rect.width / 2,
      rect.y + rect.height / 2 + 1
    )

    ctx.restore()
  }

  // 获取设置面板的位置
  function getSettingsPanelRect() {
    return getLayout()
      .settingsPanelRect
  }

  // 获取音效开关的位置
  function getSoundToggleRect() {
    return getLayout()
      .soundToggleRect
  }

  function getSoundToggleHitRect() {
    return getLayout()
      .soundToggleHitRect
  }

  // 获取震动开关的位置
  function getVibrationToggleRect() {
    return getLayout()
      .vibrationToggleRect
  }

  function getVibrationToggleHitRect() {
    return getLayout()
      .vibrationToggleHitRect
  }

  // 绘制开关
  function drawToggleSwitch(
    rect,
    enabled
  ) {
    const layout = getLayout()

    drawRoundedRect(
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      layout.radii.toggle,
      enabled
        ? '#f6a623'
        : '#c8c0ba'
    )

    const knobPadding = Math.max(
      3,
      3 * layout.scale
    )

    const knobRadius = Math.max(
      7,
      rect.height / 2 -
        knobPadding
    )

    const knobX =
      enabled
        ? rect.x +
          rect.width -
          knobRadius -
          knobPadding
        : rect.x +
          knobRadius +
          knobPadding

    const knobY =
      rect.y + rect.height / 2

    ctx.beginPath()

    ctx.arc(
      knobX,
      knobY,
      knobRadius,
      0,
      Math.PI * 2
    )

    ctx.fillStyle = '#ffffff'
    ctx.fill()
  }

  // 绘制设置面板
  function drawSettingsPanel(options) {
    const layout = getLayout()

    const panel =
      getSettingsPanelRect()

    const soundEnabled =
      options.soundEnabled !== false

    const vibrationEnabled =
      options.vibrationEnabled !== false

    const rowHeight =
      panel.height / 2

    ctx.save()

    // 面板阴影
    ctx.shadowColor =
      'rgba(80, 60, 50, 0.22)'

    ctx.shadowBlur =
      12 * layout.scale

    ctx.shadowOffsetY =
      4 * layout.scale

    drawRoundedRect(
      panel.x,
      panel.y,
      panel.width,
      panel.height,
      layout.radii.panel,
      '#fff8e8'
    )

    // 关闭后续内容的阴影
    ctx.shadowColor = 'transparent'
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0

    // 中间分隔线
    ctx.beginPath()

    ctx.moveTo(
      panel.x + 14 * layout.scale,
      panel.y + rowHeight
    )

    ctx.lineTo(
      panel.x +
        panel.width -
        14 * layout.scale,
      panel.y + rowHeight
    )

    ctx.strokeStyle = '#eadfd3'
    ctx.lineWidth = Math.max(
      1,
      layout.scale
    )
    ctx.stroke()

    ctx.fillStyle = '#6b5b53'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'

    ctx.font =
      `${layout.fontSizes.settings}px sans-serif`

    const labelX =
      panel.x +
      18 * layout.scale

    ctx.fillText(
      '音效',
      labelX,
      panel.y + rowHeight / 2
    )

    ctx.fillText(
      '震动',
      labelX,
      panel.y +
        rowHeight +
        rowHeight / 2
    )

    drawToggleSwitch(
      getSoundToggleRect(),
      soundEnabled
    )

    drawToggleSwitch(
      getVibrationToggleRect(),
      vibrationEnabled
    )

    ctx.restore()
  }

  // 获取指定格子的矩形
  function getCellRect(row, col) {
    const layout =
      getBoardLayout()

    const x =
      layout.boardX +
      layout.boardPadding +
      col *
        (
          layout.cellSize +
          layout.gap
        )

    const y =
      layout.boardY +
      layout.boardPadding +
      row *
        (
          layout.cellSize +
          layout.gap
        )

    return {
      x: x,
      y: y,
      width: layout.cellSize,
      height: layout.cellSize
    }
  }

  // 获取指定格子的中心点
  function getCellCenter(row, col) {
    const rect =
      getCellRect(row, col)

    return {
      x:
        rect.x +
        rect.width / 2,

      y:
        rect.y +
        rect.height / 2
    }
  }

  // 绘制水果格子
  function drawFruitTile(
    centerX,
    centerY,
    level,
    scale
  ) {
    const layout =
      getBoardLayout()
    const responsiveLayout =
      getLayout()

    const safeScale =
      typeof scale === 'number'
        ? scale
        : 1

    const size =
      layout.cellSize *
      safeScale

    const x =
      centerX - size / 2

    const y =
      centerY - size / 2

    const color =
      FRUIT_COLORS[level] ||
      '#d7ccc8'

    drawRoundedRect(
      x,
      y,
      size,
      size,
      Math.min(
        size / 2,
        responsiveLayout.radii.tile *
          safeScale
      ),
      color
    )

    ctx.fillStyle = '#5d4037'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.font =
      `${
        layout.cellSize *
        0.55 *
        safeScale
      }px sans-serif`

    ctx.fillText(
      FRUITS[level],
      centerX,
      centerY + 2 * safeScale
    )
  }

  // 绘制完整棋盘
  function drawBoard(
    board,
    hiddenTileIds
  ) {
    const layout =
      getBoardLayout()

    const responsiveLayout =
      getLayout()

    const hiddenIds =
      hiddenTileIds || []

    drawRoundedRect(
      layout.boardX,
      layout.boardY,
      layout.boardWidth,
      layout.boardHeight,
      responsiveLayout.radii.board,
      '#bbada0'
    )

    for (
      let row = 0;
      row < GRID_SIZE;
      row++
    ) {
      for (
        let col = 0;
        col < GRID_SIZE;
        col++
      ) {
        const rect =
          getCellRect(row, col)

        const level =
          board[row][col]

        drawRoundedRect(
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          responsiveLayout.radii.tile,
          '#d7ccc8'
        )

        const tileId =
          `${row}-${col}`

        if (
          level === 0 ||
          hiddenIds.indexOf(
            tileId
          ) !== -1
        ) {
          continue
        }

        const center =
          getCellCenter(
            row,
            col
          )

        drawFruitTile(
          center.x,
          center.y,
          level,
          1
        )
      }
    }
  }

  return {
    canvas: canvas,
    ctx: ctx,
    setLayout:
  setLayout,

getLayout:
  getLayout,
    screenWidth: screenWidth,
    screenHeight: screenHeight,

    drawRoundedRect:
      drawRoundedRect,

    getBoardLayout:
      getBoardLayout,

    getSettingsButtonRect:
      getSettingsButtonRect,

      getSettingsButtonHitRect:
  getSettingsButtonHitRect,

    drawSettingsButton:
      drawSettingsButton,

    getSettingsPanelRect:
      getSettingsPanelRect,

    getSoundToggleRect:
      getSoundToggleRect,

      getSoundToggleHitRect:
  getSoundToggleHitRect,

    getVibrationToggleRect:
      getVibrationToggleRect,

      getVibrationToggleHitRect:
  getVibrationToggleHitRect,

    drawSettingsPanel:
      drawSettingsPanel,

    getCellRect:
      getCellRect,

    getCellCenter:
      getCellCenter,

    drawFruitTile:
      drawFruitTile,

    drawBoard:
      drawBoard
  }
}

module.exports = {
  createRenderer
}