export const careerStyle = `
dialog#career {
  box-sizing: border-box;
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(660px, calc(100vw - 28px));
  max-width: none;
  max-height: min(760px, calc(100dvh - 28px));
  padding: clamp(16px, 3vw, 28px);
  overflow: auto;
  color: #e8f4f0;
  background: #101f30;
  border: 1px solid #426477;
  border-radius: 16px;
  box-shadow: 0 18px 70px #0009;
  font: 500 16px/1.4 Barlow, 'Arial Narrow', sans-serif;
  text-align: left;
  scrollbar-color: #547a83 #132334;
}
dialog#career::backdrop { background: #07121bc4; }
dialog#career *, dialog#career *::before, dialog#career *::after {
  box-sizing: border-box;
}
dialog#career header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 0 18px;
  padding: 0 0 15px;
  border-bottom: 1px solid #345266;
}
dialog#career h2 {
  margin: 0;
  color: #a4ead2;
  font: 700 clamp(24px, 5vw, 34px)/1.1 Barlow, 'Arial Narrow', sans-serif;
  letter-spacing: .045em;
}
dialog#career button {
  display: inline-block;
  position: static;
  width: auto;
  min-width: 0;
  height: auto;
  margin: 0;
  padding: 8px 14px;
  border: 1px solid #50736f;
  border-radius: 8px;
  background: #193c40;
  color: #b6f3dd;
  font: 700 15px/1.25 Barlow, 'Arial Narrow', sans-serif;
  text-transform: none;
  letter-spacing: .025em;
  cursor: pointer;
  white-space: normal;
}
dialog#career button:hover:not(:disabled) { background: #28564f; border-color: #8cdec0; }
dialog#career button:focus-visible { outline: 2px solid #ffc76b; outline-offset: 3px; }
dialog#career button:disabled { opacity: .48; cursor: default; }
dialog#career header button { flex: 0 0 auto; background: #1c3041; }
dialog#career nav {
  position: static;
  transform: none;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 14px;
  padding: 0;
}
dialog#career nav button { background: #192e40; color: #b9cdd5; }
dialog#career nav button.active {
  background: #9ce5c8;
  border-color: #9ce5c8;
  color: #102a2b;
}
dialog#career p {
  margin: 0 0 16px;
  padding: 10px 12px;
  color: #ffd18a;
  background: #293442;
  border-left: 3px solid #e8ad55;
  border-radius: 5px;
}
dialog#career section {
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 0;
}
dialog#career article {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 12px;
  row-gap: 3px;
  margin: 0;
  padding: 13px;
  border: 1px solid #304a5d;
  border-radius: 10px;
  background: #162a3b;
}
dialog#career article strong { grid-column: 1; color: #f0f7f3; font-size: 18px; }
dialog#career article small { grid-column: 1; color: #afc5ce; font-size: 14px; letter-spacing: normal; }
dialog#career article button { grid-column: 2; grid-row: 1 / span 2; }
dialog#career footer {
  margin: 16px 0 0;
  padding: 12px 0 0;
  border-top: 1px solid #345266;
  color: #a9bdc7;
  font-size: 14px;
}
dialog#career footer p { margin: 0; padding: 0; background: none; border: 0; color: inherit; }
@media (max-width: 420px) {
  dialog#career article { grid-template-columns: minmax(0, 1fr); }
  dialog#career article button { grid-column: 1; grid-row: auto; justify-self: start; margin-top: 5px; }
}
`;
