import {businessDirectoryLink} from '../../assets/js/navigation-context.js';
import {testLabel} from '../../assets/js/portal-context.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {demoAsOf} from '../../assets/js/demo-impact-data.js';
import {scenarioReferences,scenarioReferenceForStation,scenarioForStation} from '../../assets/js/scenario-data.js';
import {impactOverlay} from '../../assets/js/impact-overlay.js';
import {courseStrings} from '../../assets/js/course-strings.js';
export async function courseRenderer({scenarios=()=>[],businesses=()=>[],announcements=()=>[],language=()=> 'en'}={}){
 const context=vm.createContext({businessDirectoryLink,testLabel,demoAsOf,scenarioReferences,scenarioReferenceForStation,
  communityScenarios:scenarios,scenarioForStation:id=>scenarioForStation(id,scenarios()),
  impactOverlay:options=>impactOverlay({...options,scenarios:scenarios(),businesses:businesses(),language:language()}),
  businessesForStation:id=>businesses().filter(item=>item.stationId===id),communityBusinessesAvailable:()=>true,businessStationEmptyText:()=> 'No businesses at this station',
  announcementsForStation:id=>announcements().filter(item=>item.stationIds.includes(id)),communityAnnouncementsAvailable:()=>true,
  locale:language,content:value=>value?.[language()]??value?.en??value??'',
  esc:value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  t:key=>language()+':'+key,formatDate:value=>value,courseWords:()=>courseStrings[language()]
 });
 const code=(await readFile(new URL('../../assets/js/course-panel.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace(/^export /gm,'');
 return vm.runInContext(code+'\n({coursePanel,localScenarioSketch,scenarioChoices,courseRoadBasis})',context);
}
