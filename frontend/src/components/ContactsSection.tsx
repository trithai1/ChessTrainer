export function ContactsSection() {
  function handleContactSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
  }
  
  return (
    <section className="about-section contacts">
      <div>
        <p className="text-3xl font-bold">Contacts</p>
        <p><span>Name: </span>Quangtri Thai</p>
        <p><span>Email: </span>qt@email.com</p>
        <p><span>Call me at: </span>+1234567890</p>
      </div>
    </section>
  );
}
