// 棋盘配置
const GRID_SIZE = 4
const MAX_LEVEL = 8

// 水果等级
const FRUITS = {
  1: '🍒',
  2: '🍊',
  3: '🍎',
  4: '🍐',
  5: '🍑',
  6: '🍍',
  7: '🥭',
  8: '🍉'
}

// 不同水果的格子背景色
const FRUIT_COLORS = {
  1: '#ffe0e6',
  2: '#ffe0b2',
  3: '#ffcdd2',
  4: '#e1f5c4',
  5: '#ffccbc',
  6: '#fff59d',
  7: '#ffe082',
  8: '#c8e6c9'
}

// 动画时长，单位为毫秒
const ANIMATION = {
  moveDuration: 240,
  mergeDuration: 200,
  spawnDuration: 200
}

// 动画期间最多保存 3 次滑动
const INPUT_QUEUE_LIMIT = 3

module.exports = {
  GRID_SIZE,
  MAX_LEVEL,
  FRUITS,
  FRUIT_COLORS,
  ANIMATION,
  INPUT_QUEUE_LIMIT
}