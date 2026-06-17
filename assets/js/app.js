import { db } from "./firebase-config.js";
import { doc, getDoc, updateDoc } from "firebase/firestore";

const docRef = doc(db, "metrics", "main_metrics");

export const getMetrics = async () =>
  (await getDoc(docRef)).data();

export const updateMetrics = async (data) =>
  updateDoc(docRef, data);