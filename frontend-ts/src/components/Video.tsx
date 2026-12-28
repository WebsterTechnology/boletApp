import React from "react";
import styles from "../style/Video.module.css";
import htImage from "../assets/loto.jpg";

const Video = () => {
  return (
    <div className={styles.videoContainer}>
      <div className={styles.videoWrapper}>
        <img
          src={htImage}
          alt="HT NOVA TECH — tablo jwèt ak miltiplikatè yo"
          className={styles.videoImage}
        />
      </div>
    </div>
  );
};

export default Video;

