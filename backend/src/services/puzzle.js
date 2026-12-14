export function lowerBound(rating) {
  let left = 0;
  let right = this.puzzles.length;

  while (left < right) {
    const mid = Math.floor((left + right) / 2);

    if (this.puzzles[mid].rating < rating) {
      left = mid + 1;
    } else {
      right = mid;
    }
  }
  return left;
}

export function getPuzzle(index) {
  return this.puzzles[index];
}

export function getRandomPuzzle(rating, range = 100) {
  const minIndex = this.lowerBound(rating - range);
  const maxIndex = this.lowerBound(rating + range + 1);

  if (minIndex === maxIndex) return null;

  const index = minIndex + Math.floor(Math.random() * (maxIndex - minIndex));
  return index;
}

export function evaluateMove(puzzle, moveIndex, moveUCI) {
  return puzzle.moves[moveIndex] === moveUCI;
}
