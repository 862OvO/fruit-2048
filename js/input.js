// 创建方向等待队列
function createDirectionQueue(limit) {
  const queue = []

  // 将方向加入队尾
  function enqueue(direction) {
    if (queue.length >= limit) {
      return false
    }

    queue.push(direction)
    return true
  }

  // 取出最早加入的方向
  function takeNext() {
    if (queue.length === 0) {
      return null
    }

    return queue.shift()
  }

  // 清空全部等待操作
  function clear() {
    queue.length = 0
  }

  function getLength() {
    return queue.length
  }

  return {
    enqueue: enqueue,
    takeNext: takeNext,
    clear: clear,
    getLength: getLength
  }
}

module.exports = {
  createDirectionQueue
}