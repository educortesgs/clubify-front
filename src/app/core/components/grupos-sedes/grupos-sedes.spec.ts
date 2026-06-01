import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GruposSedes } from './grupos-sedes';

describe('GruposSedes', () => {
  let component: GruposSedes;
  let fixture: ComponentFixture<GruposSedes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GruposSedes],
    }).compileComponents();

    fixture = TestBed.createComponent(GruposSedes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
