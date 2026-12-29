import { useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import NewOrder from './pages/NewOrder.jsx';
import Shops from './pages/Shops.jsx';
import Track from './pages/Track.jsx';
import Groups from './pages/Groups.jsx';
import ShopDesk from './pages/ShopDesk.jsx';

const pages = {
  home: Home,
  order: NewOrder,
  shops: Shops,
  track: Track,
  groups: Groups,
  desk: ShopDesk,
};

export default function App() {
  const [view, setView] = useState('home');
  const Page = pages[view];

  return (
    <>
      <Header view={view} setView={setView} />
      <Page setView={setView} />
      <Footer setView={setView} />
    </>
  );
}
