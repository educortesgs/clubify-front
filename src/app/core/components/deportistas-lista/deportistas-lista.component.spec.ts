import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeportistasListaComponent } from './deportistas-lista.component';

describe('DeportistasListaComponent', () => {
  let component: DeportistasListaComponent;
  let fixture: ComponentFixture<DeportistasListaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeportistasListaComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DeportistasListaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
