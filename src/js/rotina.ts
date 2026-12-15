import { initializeApp } from 'firebase/app';
import { getDatabase, ref, runTransaction } from 'firebase/database';

// Ponte com o app Rotina (mesma ideia da ponte Rotina -> Finanças): segunda conexão Firebase
const ROTINA_CONFIG = {
  apiKey: "AIzaSyDytzPCQOItH7iUSSRwDAdMA7u1znNBIz4",
  authDomain: "rotina-familia-alves.firebaseapp.com",
  databaseURL: "https://rotina-familia-alves-default-rtdb.firebaseio.com",
  projectId: "rotina-familia-alves",
  storageBucket: "rotina-familia-alves.firebasestorage.app",
  messagingSenderId: "809425013156",
  appId: "1:809425013156:web:71b324195a355ac29ad931"
};

const rotina = getDatabase(initializeApp(ROTINA_CONFIG, 'rotina'));

// Grava +1 estrela como bônus no extrato da Duda e soma no saldo
export async function sendStarToRotina(trackTitle: string) {
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const entry = {
    id: now.getTime(),
    date: `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`,
    tipo: 'bonus',
    delta: 1,
    motivo: `DuoNerd: ${trackTitle}`,
    autor: 'DuoNerd',
    vistaPelaDuda: false
  };
  try {
    await runTransaction(ref(rotina, 'familia_alves/historicoEstrelas'), (cur) => [
      entry,
      ...Object.values(cur || {}).filter(Boolean)
    ]);
    await runTransaction(ref(rotina, 'familia_alves/estrelasTotais'), (cur) => (Number(cur) || 0) + 1);
  } catch (err) {
    console.warn('Falha ao enviar estrela ao Rotina:', err);
  }
}
