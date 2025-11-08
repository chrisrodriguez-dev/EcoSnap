import styles from './dashboard.module.css'

export default function DashboardPage() {
  return (
    <div className={styles.appWrapper}>
        <div className={styles.greeting}>
            <h1 className={styles.dashboardHeader}>Hi, Jake!</h1>
        </div>
        <div className={styles.userGreeting}>
            <div className={styles.greetingLeft}>
                <h4>Level 5 Recycler</h4>
                <h1>250 Points</h1>
            </div>
            <div className={styles.greetingRight}>
                <img src="pfp.jpg" alt="" />
            </div>
        </div>
        <div className={styles.progressHeader}>
            <h1 className={styles.dashboardHeader}>Weekly Progress</h1>
        </div>
        <div className={styles.progressWrapper}></div>
        <div className={styles.leaderboardsHeader}></div>
    </div>
  );
}
