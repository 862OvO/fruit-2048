const {
  GRID_SIZE,
  MAX_LEVEL
} = require('./config')

// 创建全空的 4×4 棋盘
function createEmptyBoard() {
  const board = []

  for (let row = 0; row < GRID_SIZE; row++) {
    const newRow = []

    for (let col = 0; col < GRID_SIZE; col++) {
      newRow.push(0)
    }

    board.push(newRow)
  }

  return board
}

// 深复制棋盘
function cloneBoard(board) {
  return board.map(function (row) {
    return row.slice()
  })
}

// 获取所有空格
function getEmptyCells(board) {
  const emptyCells = []

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (board[row][col] === 0) {
        emptyCells.push({
          row: row,
          col: col
        })
      }
    }
  }

  return emptyCells
}

// 随机生成一个低级水果
function addRandomFruit(board) {
  const emptyCells = getEmptyCells(board)

  if (emptyCells.length === 0) {
    return null
  }

  const randomIndex = Math.floor(
    Math.random() * emptyCells.length
  )

  const position = emptyCells[randomIndex]
  const level = Math.random() < 0.9 ? 1 : 2

  board[position.row][position.col] = level

  // 返回位置，后面用于出现动画
  return {
    row: position.row,
    col: position.col,
    level: level
  }
}

// 比较两个棋盘是否相同
function boardsAreEqual(firstBoard, secondBoard) {
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (firstBoard[row][col] !== secondBoard[row][col]) {
        return false
      }
    }
  }

  return true
}

// 根据方向取得一行或一列的处理顺序
function getLineCoordinates(direction, lineIndex) {
  const coordinates = []

  for (let offset = 0; offset < GRID_SIZE; offset++) {
    if (direction === 'left') {
      coordinates.push({
        row: lineIndex,
        col: offset
      })
    } else if (direction === 'right') {
      coordinates.push({
        row: lineIndex,
        col: GRID_SIZE - 1 - offset
      })
    } else if (direction === 'up') {
      coordinates.push({
        row: offset,
        col: lineIndex
      })
    } else if (direction === 'down') {
      coordinates.push({
        row: GRID_SIZE - 1 - offset,
        col: lineIndex
      })
    }
  }

  return coordinates
}

// 计算一次移动
function calculateMove(board, direction) {
  const validDirections = [
    'left',
    'right',
    'up',
    'down'
  ]

  if (validDirections.indexOf(direction) === -1) {
    throw new Error(
      `不支持的移动方向：${direction}`
    )
  }

  const nextBoard = createEmptyBoard()
  const movements = []
  const merges = []

  let scoreGain = 0

  // 分别处理四行或四列
  for (
    let lineIndex = 0;
    lineIndex < GRID_SIZE;
    lineIndex++
  ) {
    const coordinates = getLineCoordinates(
      direction,
      lineIndex
    )

    const tiles = []

    // 按移动方向取出所有非空水果
    for (
      let index = 0;
      index < coordinates.length;
      index++
    ) {
      const position = coordinates[index]
      const level = board[position.row][position.col]

      if (level !== 0) {
        tiles.push({
          level: level,
          from: {
            row: position.row,
            col: position.col
          }
        })
      }
    }

    let tileIndex = 0
    let targetIndex = 0

    while (tileIndex < tiles.length) {
      const current = tiles[tileIndex]
      const next = tiles[tileIndex + 1]
      const target = coordinates[targetIndex]

      const mergeId =
        `${direction}-${lineIndex}-${targetIndex}`

      // 两个相同水果合并
      if (
        next &&
        current.level === next.level &&
        current.level < MAX_LEVEL
      ) {
        const newLevel = current.level + 1

        nextBoard[target.row][target.col] = newLevel

        // 第一个参与合并的水果
        movements.push({
          tileId:
            `${current.from.row}-${current.from.col}`,
          level: current.level,
          from: current.from,
          to: {
            row: target.row,
            col: target.col
          },
          merged: true,
          mergeId: mergeId
        })

        // 第二个参与合并的水果
        movements.push({
          tileId:
            `${next.from.row}-${next.from.col}`,
          level: next.level,
          from: next.from,
          to: {
            row: target.row,
            col: target.col
          },
          merged: true,
          mergeId: mergeId
        })

        // 记录合并后的水果
        merges.push({
          mergeId: mergeId,
          row: target.row,
          col: target.col,
          level: newLevel
        })

        scoreGain += Math.pow(2, newLevel)

        // 两个水果已经合并，因此跳过两个
        tileIndex += 2
      } else {
        // 没有合并，只进行移动
        nextBoard[target.row][target.col] =
          current.level

        movements.push({
          tileId:
            `${current.from.row}-${current.from.col}`,
          level: current.level,
          from: current.from,
          to: {
            row: target.row,
            col: target.col
          },
          merged: false,
          mergeId: null
        })

        tileIndex += 1
      }

      targetIndex += 1
    }
  }

  return {
    moved: !boardsAreEqual(board, nextBoard),
    nextBoard: nextBoard,
    scoreGain: scoreGain,
    movements: movements,
    merges: merges
  }
}

// 判断游戏是否结束
function isGameOver(board) {
  if (getEmptyCells(board).length > 0) {
    return false
  }

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const current = board[row][col]

      // 检查右侧
      if (
        col < GRID_SIZE - 1 &&
        current < MAX_LEVEL &&
        current === board[row][col + 1]
      ) {
        return false
      }

      // 检查下方
      if (
        row < GRID_SIZE - 1 &&
        current < MAX_LEVEL &&
        current === board[row + 1][col]
      ) {
        return false
      }
    }
  }

  return true
}

module.exports = {
  createEmptyBoard,
  cloneBoard,
  getEmptyCells,
  addRandomFruit,
  calculateMove,
  isGameOver
}