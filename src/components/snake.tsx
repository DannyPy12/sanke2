import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  SafeAreaView
} from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const CELL_SIZE = Math.floor(Math.min(SCREEN_WIDTH - 40, SCREEN_HEIGHT - 200) / 16);
const GRID_SIZE = 16;
const GAME_BOARD_SIZE = GRID_SIZE * CELL_SIZE;

type Position = { x: number; y: number };
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

// Componente optimizado para segmentos de serpiente
const SnakeSegment = React.memo(({ segment, index, darkMode, cellSize }: {
  segment: Position;
  index: number;
  darkMode: boolean;
  cellSize: number;
}) => {
  const segmentStyle = useMemo(() => ({
    position: 'absolute' as const,
    borderRadius: 3,
    backgroundColor: index === 0
      ? (darkMode ? '#4ade80' : '#10b981')
      : (darkMode ? '#22c55e' : '#059669'),
    width: cellSize - 2,
    height: cellSize - 2,
    left: segment.x * cellSize + 1,
    top: segment.y * cellSize + 1,
  }), [segment.x, segment.y, index, darkMode, cellSize]);

  return <View style={segmentStyle} />;
});

// Componente optimizado para la comida
const Food = React.memo(({ food, darkMode, cellSize }: {
  food: Position;
  darkMode: boolean;
  cellSize: number;
}) => {
  const foodStyle = useMemo(() => ({
    position: 'absolute' as const,
    backgroundColor: darkMode ? '#ef4444' : '#dc2626',
    width: cellSize - 2,
    height: cellSize - 2,
    left: food.x * cellSize + 1,
    top: food.y * cellSize + 1,
    borderRadius: cellSize / 2,
    elevation: 3,
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
  }), [food.x, food.y, darkMode, cellSize]);

  return <View style={foodStyle} />;
});

export default function SnakeGame() {
  const [snake, setSnake] = useState<Position[]>([{ x: 8, y: 8 }]);
  const [food, setFood] = useState<Position>({ x: 4, y: 4 });
  const [direction, setDirection] = useState<Direction>("RIGHT");
  const [gameRunning, setGameRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [darkMode, setDarkMode] = useState(true);
  const [gameOver, setGameOver] = useState(false);

  // Usar ref para evitar re-renders innecesarios
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const directionRef = useRef(direction);
  directionRef.current = direction;

  const generateFood = useCallback(() => {
    let newFood;
    let attempts = 0;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      attempts++;
    } while (
      attempts < 50 &&
      snake.some(segment => segment.x === newFood.x && segment.y === newFood.y)
    );
    return newFood;
  }, [snake]);

  const resetGame = useCallback(() => {
    setSnake([{ x: 8, y: 8 }]);
    setFood({ x: 4, y: 4 });
    setDirection("RIGHT");
    setScore(0);
    setGameOver(false);
    setGameRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  }, []);

  const moveSnake = useCallback(() => {
    if (!gameRunning || gameOver) return;

    setSnake(prevSnake => {
      const head = { ...prevSnake[0] };
      const currentDirection = directionRef.current;

      switch (currentDirection) {
        case "UP":
          head.y -= 1;
          break;
        case "DOWN":
          head.y += 1;
          break;
        case "LEFT":
          head.x -= 1;
          break;
        case "RIGHT":
          head.x += 1;
          break;
      }

      // Verificar colisiones de manera optimizada
      if (head.x < 0 || head.y < 0 || head.x >= GRID_SIZE || head.y >= GRID_SIZE ||
          prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        setGameOver(true);
        setGameRunning(false);
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];

      // Verificar comida usando refs para evitar dependencias
      if (head.x === food.x && head.y === food.y) {
        setScore(prev => prev + 10);
        setDarkMode(prev => !prev); // Cambiar tema automáticamente
        // Generar nueva comida en el próximo frame para evitar bloqueos
        setTimeout(() => {
          setFood({
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE),
          });
        }, 0);
        return newSnake;
      } else {
        newSnake.pop();
        return newSnake;
      }
    });
  }, [gameRunning, gameOver, food.x, food.y]);

  // Optimizar el intervalo del juego
  useEffect(() => {
    if (gameRunning && !gameOver) {
      intervalRef.current = setInterval(moveSnake, 120); // Más rápido
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [gameRunning, gameOver, moveSnake]);

  const handleDirectionChange = useCallback((newDirection: Direction) => {
    const opposites = {
      UP: "DOWN",
      DOWN: "UP",
      LEFT: "RIGHT",
      RIGHT: "LEFT"
    };

    if (opposites[newDirection] !== directionRef.current) {
      setDirection(newDirection);
      if (!gameRunning && !gameOver) {
        setGameRunning(true);
      }
    }
  }, [gameRunning, gameOver]);

  const toggleTheme = useCallback(() => {
    setDarkMode(prev => !prev);
  }, []);

  // Memoizar estilos estáticos para evitar re-cálculos
  const containerStyle = useMemo(() => [
    styles.container,
    { backgroundColor: darkMode ? '#0f0f23' : '#f0f4f8' }
  ], [darkMode]);

  const gameBoardStyle = useMemo(() => [
    styles.gameBoard,
    {
      backgroundColor: darkMode ? 'rgba(45, 55, 72, 0.8)' : 'rgba(255, 255, 255, 0.9)',
      borderColor: darkMode ? '#4c51bf' : '#667eea',
      width: GAME_BOARD_SIZE,
      height: GAME_BOARD_SIZE,
    }
  ], [darkMode]);

  const scoreContainerStyle = useMemo(() => [
    styles.scoreContainer,
    { backgroundColor: darkMode ? 'rgba(66, 153, 225, 0.1)' : 'rgba(255, 255, 255, 0.8)' }
  ], [darkMode]);

  return (
    <SafeAreaView style={containerStyle}>
      <StatusBar
        barStyle={darkMode ? 'light-content' : 'dark-content'}
        backgroundColor={darkMode ? '#0f0f23' : '#f0f4f8'}
      />

      {/* Header optimizado */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: darkMode ? '#ffffff' : '#2d3748' }]}>
            🐍 Snake Game
          </Text>
          <TouchableOpacity
            style={[styles.themeButton, { backgroundColor: darkMode ? '#4299e1' : '#2d3748' }]}
            onPress={toggleTheme}
            activeOpacity={0.8}
          >
            <Text style={styles.themeButtonText}>{darkMode ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
        </View>

        <View style={scoreContainerStyle}>
          <Text style={[styles.scoreText, { color: darkMode ? '#4ade80' : '#059669' }]}>
            Puntos: {score}
          </Text>
          <Text style={[styles.sizeText, { color: darkMode ? '#60a5fa' : '#2563eb' }]}>
            Tamaño: {snake.length}
          </Text>
        </View>
      </View>

      {/* Game Board optimizado */}
      <View style={gameBoardStyle}>
        {/* Renderizado optimizado de la serpiente */}
        {snake.map((segment, index) => (
          <SnakeSegment
            key={`snake-${index}`}
            segment={segment}
            index={index}
            darkMode={darkMode}
            cellSize={CELL_SIZE}
          />
        ))}

        {/* Comida optimizada */}
        <Food food={food} darkMode={darkMode} cellSize={CELL_SIZE} />

        {/* Game Over Overlay */}
        {gameOver && (
          <View style={styles.gameOverOverlay}>
            <Text style={{ fontSize: 40, marginBottom: 10 }}>💀</Text>
            <Text style={styles.gameOverText}>¡Game Over!</Text>
            <Text style={styles.gameOverScore}>Puntuación final: {score}</Text>
            <TouchableOpacity
              style={styles.playAgainButton}
              onPress={resetGame}
              activeOpacity={0.8}
            >
              <Text style={styles.playAgainText}>Jugar de nuevo</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Start Message */}
      {!gameRunning && !gameOver && (
        <View style={[styles.startMessage, {
          backgroundColor: darkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)'
        }]}>
          <Text style={[styles.startMessageText, {
            color: darkMode ? '#93c5fd' : '#1d4ed8'
          }]}>
            ¡Toca cualquier flecha para comenzar!
          </Text>
        </View>
      )}

      {/* Controles optimizados */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.controlButton, {
            backgroundColor: darkMode ? '#8b5cf6' : '#7c3aed'
          }]}
          onPress={() => handleDirectionChange("UP")}
          activeOpacity={0.6}
        >
          <Text style={styles.controlButtonText}>↑</Text>
        </TouchableOpacity>

        <View style={styles.horizontalControls}>
          <TouchableOpacity
            style={[styles.controlButton, {
              backgroundColor: darkMode ? '#8b5cf6' : '#7c3aed'
            }]}
            onPress={() => handleDirectionChange("LEFT")}
            activeOpacity={0.6}
          >
            <Text style={styles.controlButtonText}>←</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.controlButton, {
              backgroundColor: darkMode ? '#8b5cf6' : '#7c3aed'
            }]}
            onPress={() => handleDirectionChange("RIGHT")}
            activeOpacity={0.6}
          >
            <Text style={styles.controlButtonText}>→</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.controlButton, {
            backgroundColor: darkMode ? '#8b5cf6' : '#7c3aed'
          }]}
          onPress={() => handleDirectionChange("DOWN")}
          activeOpacity={0.6}
        >
          <Text style={styles.controlButtonText}>↓</Text>
        </TouchableOpacity>
      </View>

      {/* Reset button */}
      <TouchableOpacity
        style={[styles.resetButton, {
          backgroundColor: darkMode ? '#4b5563' : '#d1d5db'
        }]}
        onPress={resetGame}
        activeOpacity={0.8}
      >
        <Text style={[styles.resetButtonText, {
          color: darkMode ? '#e5e7eb' : '#374151'
        }]}>
          🔄 Reiniciar
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  header: {
    width: '100%',
    marginBottom: 20,
    paddingTop: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  themeButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  themeButtonText: {
    fontSize: 20,
  },
  scoreContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  scoreText: {
    fontSize: 18,
    fontWeight: '600',
  },
  sizeText: {
    fontSize: 18,
    fontWeight: '600',
  },
  gameBoard: {
    borderRadius: 15,
    borderWidth: 2,
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  gameOverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
  },
  gameOverText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  gameOverScore: {
    color: 'white',
    fontSize: 18,
    marginBottom: 20,
  },
  playAgainButton: {
    backgroundColor: '#8b5cf6',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    elevation: 5,
  },
  playAgainText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  startMessage: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },
  startMessageText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  controlsContainer: {
    alignItems: 'center',
  },
  controlButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 8,
    elevation: 6,
    shadowColor: '#8b5cf6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  controlButtonText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  horizontalControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 140,
  },
  resetButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 20,
    elevation: 3,
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});