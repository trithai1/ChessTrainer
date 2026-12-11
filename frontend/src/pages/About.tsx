import { AboutSection } from "../components/AboutSection";
import { CreditSection } from "../components/CreditSection";
import { ContactsSection } from "../components/ContactsSection";
import yellingWomenVsCat from "../assets/img/yelling_women_versus_chess_cat.png";


export function About() {
  return (
    <div className="flex p-[20px]">
      <div className="about-page">
        <AboutSection />
        
        <div className="cat-img">
          <img src={yellingWomenVsCat} alt="cat-photo" />
        </div>

        <CreditSection />
        <ContactsSection />
      </div>
    </div>
  );
}
