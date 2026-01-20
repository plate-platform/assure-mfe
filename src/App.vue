<script setup>
import { ref } from 'vue'

const testSuites = ref([
  { name: 'Unit Tests', total: 1247, passed: 1243, failed: 4, coverage: '92%' },
  { name: 'Integration Tests', total: 456, passed: 451, failed: 5, coverage: '87%' },
  { name: 'E2E Tests', total: 89, passed: 87, failed: 2, coverage: '78%' },
  { name: 'Performance Tests', total: 34, passed: 33, failed: 1, coverage: '85%' },
])
</script>

<template>
  <div class="assure-container">
    <div class="header">
      <h1>✅ Assure - Quality & Testing</h1>
      <p>Automated testing and quality assurance</p>
    </div>
    
    <div class="test-grid">
      <div v-for="suite in testSuites" :key="suite.name" class="test-card">
        <h3>{{ suite.name }}</h3>
        <div class="test-stats">
          <div class="stat-row">
            <span class="label">Total:</span>
            <span class="value">{{ suite.total }}</span>
          </div>
          <div class="stat-row">
            <span class="label">Passed:</span>
            <span class="value passed">{{ suite.passed }}</span>
          </div>
          <div class="stat-row">
            <span class="label">Failed:</span>
            <span class="value failed">{{ suite.failed }}</span>
          </div>
          <div class="stat-row">
            <span class="label">Coverage:</span>
            <span class="value">{{ suite.coverage }}</span>
          </div>
        </div>
        <div class="progress-bar">
          <div class="progress" :style="{ width: suite.coverage }"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.assure-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  padding: 2rem;
  color: white;
}

.header {
  margin-bottom: 2rem;
}

.header h1 {
  font-size: 2.5rem;
  margin: 0 0 0.5rem 0;
}

.header p {
  font-size: 1.1rem;
  opacity: 0.9;
}

.test-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}

.test-card {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  padding: 1.5rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.test-card h3 {
  margin: 0 0 1rem 0;
  font-size: 1.3rem;
}

.test-stats {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-row .label {
  font-size: 0.9rem;
  opacity: 0.8;
}

.stat-row .value {
  font-weight: 600;
  font-size: 1.1rem;
}

.value.passed {
  color: #4caf50;
}

.value.failed {
  color: #f44336;
}

.progress-bar {
  height: 8px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  overflow: hidden;
}

.progress {
  height: 100%;
  background: rgba(255, 255, 255, 0.9);
  transition: width 0.3s ease;
}
</style>
