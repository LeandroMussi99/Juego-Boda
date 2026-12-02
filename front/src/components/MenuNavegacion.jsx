import { NavLink } from 'react-router-dom';
import { Target, Trophy, ShieldCheck } from 'lucide-react';
import styles from './MenuNavegacion.module.css';

const MenuNavegacion = ({ esAdmin }) => {
  return (
    <nav className={styles.menu}>
      <NavLink to="/" className={({ isActive }) => isActive ? `${styles.link} ${styles.activo}` : styles.link}>
        <span><Target size={20} strokeWidth={1.8}/></span>
        Misiones
      </NavLink>
      
      <NavLink to="/ranking" className={({ isActive }) => isActive ? `${styles.link} ${styles.activo}` : styles.link}>
        <span><Trophy size={20} strokeWidth={1.8}/></span>
        Ranking
      </NavLink>

      {esAdmin && (
        <NavLink to="/admin" className={({ isActive }) => isActive ? `${styles.link} ${styles.activo}` : styles.link}>
          <span><ShieldCheck size={20} strokeWidth={1.8}/></span>
          Admin
        </NavLink>
      )}
    </nav>
  );
};

export default MenuNavegacion;