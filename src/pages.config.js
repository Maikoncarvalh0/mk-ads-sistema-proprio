import __Layout from './Layout.jsx';

import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import Clients from './pages/Clients';
import SocialCalendar from './pages/SocialCalendar';
import Reports from './pages/Reports';
import Finance from './pages/Finance';
import Settings from './pages/Settings';
import Anotacoes from './pages/Anotacoes';
import Packages from './pages/Packages';
import Drive from './pages/Drive';
import Cronograma from './pages/Cronograma';
import CronogramaMensal from './pages/CronogramaMensal';
import GoogleCallback from './pages/GoogleCallback';
import MapaMental from './pages/MapaMental';
import GestaoClientes from './pages/GestaoClientes';
import Equipe from './pages/Equipe';
import ConectarClaude from './pages/ConectarClaude';

export const PAGES = {
    "Dashboard": Dashboard,
    "Tasks": Tasks,
    "Clients": Clients,
    "SocialCalendar": SocialCalendar,
    "Reports": Reports,
    "Finance": Finance,
    "Settings": Settings,
    "Anotacoes": Anotacoes,
    "Packages": Packages,
    "Drive": Drive,
    "Cronograma": Cronograma,
    "CronogramaMensal": CronogramaMensal,
    "GoogleCallback": GoogleCallback,
    "MapaMental": MapaMental,
    "GestaoClientes": GestaoClientes,
    "Equipe": Equipe,
    "ConectarClaude": ConectarClaude,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};