// 여러 화면이 함께 쓰는 축하 효과 (생일파티 축하, 우리 집 성장 축하)

// 축하 꽃가루: area 위에서 떨어진다
export function playConfetti(scene, area, count = 60) {
  const colors = [0xe8505b, 0xf6c94a, 0x5aa9d6, 0x6bb64a, 0xb48ae0];
  const left = area.x - area.width / 2;
  for (let i = 0; i < count; i++) {
    const piece = scene.add.rectangle(left + Math.random() * area.width, area.y - area.height / 2 - Math.random() * 120, 10, 16, colors[i % colors.length]).setDepth(300);
    scene.tweens.add({
      targets: piece,
      y: area.y + area.height / 2,
      angle: Phaser.Math.Between(180, 720),
      duration: Phaser.Math.Between(1400, 2400),
      delay: Math.random() * 600,
      onComplete: () => piece.destroy(),
    });
  }
}

// 반짝이: (x, y) 둘레에 노란 별이 차례로 커졌다 사라진다
export function playSparkles(scene, x, y, radius = 140, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const star = scene.add.star(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.8, 5, 7, 18, 0xffd86b)
      .setStrokeStyle(2, 0xffffff).setScale(0).setDepth(300);
    scene.tweens.add({
      targets: star,
      scale: 1,
      angle: 90,
      duration: 350,
      delay: i * 70,
      yoyo: true,
      hold: 300,
      onComplete: () => star.destroy(),
    });
  }
}
