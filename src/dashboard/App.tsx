import { HashRouter as Router } from 'react-router-dom';
import { AppRouter } from './router';
import { Layout } from './components/layout/Layout';
import { ThemeProvider } from './context/ThemeContext';

export default function App() {
  return (
    <ThemeProvider>
      <Router>
        <Layout>
          <AppRouter />
        </Layout>
      </Router>
    </ThemeProvider>
  );
}
