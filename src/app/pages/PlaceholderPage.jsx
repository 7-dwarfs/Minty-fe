import { useLocation, useParams } from 'react-router';
import styles from './PlaceholderPage.module.css';

export default function PlaceholderPage({ featureId, title, description }) {
  const location = useLocation();
  const params = useParams();
  const paramEntries = Object.entries(params).filter(([, value]) => value !== undefined);

  return (
    <section className={styles.placeholderCard}>
      {featureId ? <span className={styles.featureId}>{featureId}</span> : null}
      <h1 className={styles.title}>{title}</h1>
      {description ? <p className={styles.description}>{description}</p> : null}
      <div className={styles.routeInfo}>
        <span className={styles.routeLabel}>route</span>
        <code className={styles.routePath}>{location.pathname}</code>
        {paramEntries.length > 0 ? (
          <span className={styles.routeParams}>
            {paramEntries.map(([key, value]) => `${key}=${value}`).join(' · ')}
          </span>
        ) : null}
      </div>
    </section>
  );
}
