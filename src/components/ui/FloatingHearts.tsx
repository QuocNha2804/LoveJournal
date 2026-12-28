import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

const HEARTS = [
  { id: 'h1', left: '8%', size: 16, delay: 0, duration: 5200, emoji: '💗' },
  { id: 'h2', left: '24%', size: 13, delay: 900, duration: 6000, emoji: '🌸' },
  { id: 'h3', left: '52%', size: 14, delay: 1700, duration: 5600, emoji: '💕' },
  { id: 'h4', left: '76%', size: 15, delay: 500, duration: 6400, emoji: '✨' },
  { id: 'h5', left: '90%', size: 13, delay: 2200, duration: 5400, emoji: '💖' },
];

function FloatingItem({
  left,
  size,
  delay,
  duration,
  emoji,
}: {
  left: string;
  size: number;
  delay: number;
  duration: number;
  emoji: string;
}) {
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay, duration]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, -120],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.2, 0.8, 1],
    outputRange: [0, 0.35, 0.28, 0],
  });

  return (
    <Animated.View
      style={[
        styles.heart,
        {
          left: left as `${number}%`,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Text style={{ fontSize: size }}>{emoji}</Text>
    </Animated.View>
  );
}

export function FloatingHearts() {
  return (
    <View style={styles.container} pointerEvents="none">
      {HEARTS.map((item) => (
        <FloatingItem key={item.id} {...item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  heart: {
    position: 'absolute',
    bottom: 0,
  },
});
