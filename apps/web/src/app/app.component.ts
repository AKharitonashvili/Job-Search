import { Component } from "@angular/core";

@Component({
  selector: "job-search-root",
  standalone: true,
  template: `
    <main class="page-shell">
      <header class="topbar">
        <a class="brand" href="/" aria-label="Job-Search home"><span class="brand-mark">J</span> jobsearch<span class="brand-dot">.</span></a>
        <nav aria-label="Main navigation"><a class="active" href="#jobs">Find jobs</a><a href="#companies">Companies</a></nav>
        <div class="account-actions"><a class="sign-in" href="#sign-in">Sign in</a><a class="post-job" href="#post-job">Post a job <span>↗</span></a></div>
      </header>

      <section class="hero" id="jobs">
        <div class="hero-copy">
          <div class="eyebrow"><span class="eyebrow-line"></span> YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>Work that<br>moves you <span>forward.</span></h1>
          <p>Find meaningful work with teams building what’s next. Your next opportunity is closer than you think.</p>
          <form class="search-bar" (submit)="$event.preventDefault()">
            <label class="search-field"><span class="search-icon">⌕</span><input aria-label="Job title or keyword" placeholder="Job title or keyword"></label>
            <span class="search-divider"></span>
            <label class="location-field"><span class="pin-icon">⌖</span><input aria-label="City or remote" placeholder="City or remote"></label>
            <button type="submit">Search jobs <span>→</span></button>
          </form>
          <div class="popular"><span>Popular:</span><a href="#angular">Product Designer</a><a href="#engineer">Frontend Engineer</a><a href="#marketing">Marketing</a></div>
        </div>
        <div class="hero-art" aria-label="People collaborating in an illustrated studio">
          <div class="art-sun"></div><div class="art-window"><i></i><i></i><i></i><i></i></div>
          <div class="plant plant-left"><b></b><b></b><b></b><b></b><b></b><i></i></div>
          <div class="desk"></div><div class="laptop"><span></span></div>
          <div class="person person-left"><div class="hair"></div><div class="head"><i></i></div><div class="neck"></div><div class="body"><b></b></div><div class="arm"></div></div>
          <div class="person person-right"><div class="hair"></div><div class="head"><i></i></div><div class="neck"></div><div class="body"><b></b></div><div class="arm"></div></div>
          <div class="floating-card"><span class="card-spark">✳</span><div><b>Good things are<br>in the making.</b><small>Find your next move</small></div><span class="card-arrow">↗</span></div>
          <div class="art-caption"><span class="caption-dot"></span> GOOD WORK, GOOD PEOPLE</div>
        </div>
      </section>

      <section class="below-fold" id="companies"><div><span class="section-kicker">A BETTER WAY TO WORK</span><h2>Find a place to do your best work.</h2></div><a href="#jobs">Explore all opportunities <span>↗</span></a></section>
      <footer><span>© 2026 Job-Search</span><span>Made for what’s next <b>✳</b></span></footer>
    </main>
  `,
})
export class AppComponent {}
