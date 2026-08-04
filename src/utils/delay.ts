export function randomDelay(minSeconds: number, maxSeconds: number): Promise<void> {
  const ms = (Math.random() * (maxSeconds - minSeconds) + minSeconds) * 1000;
  return new Promise((resolve) => setTimeout(resolve, ms));
}
